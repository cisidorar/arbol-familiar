import { nameSearchPatterns } from "@/lib/name-search";
import { viewerCanReview } from "./review";
import { FICHA_PHOTO_PREFIX, limitLiving, photoVisibleSql } from "../privacy";
import type { TimelineSource } from "../timeline";
import { uniquePlaceParts } from "../plain-words";
import { childEventRole, childPhotosByEvent, mergeSources, onlyYear, type FactPhoto } from "../child-facts";
import { getSession } from "../auth/session";
import { canEdit as roleCanEdit } from "../auth/roles";
import { COMUNAS } from "../geo/places";
import { canonicalCemetery } from "../geo/cemeteries";
import { REGION_NAMES } from "../geo/regions-light";
import { getPool } from "../db/pool";
import { approxAgeAtDeath, dateForEditing, diedAsChild, pointText, researchFactForm } from "../edit";
import { applyResearch } from "../research";
import {
  describeEvent,
  displayDateText,
  eventLabel,
  ageBetween,
  isApproxDate,
  preciseDay,
  rangeEnd,
  sortTimeline,
  type TimelineEntry,
} from "../timeline";
import { loadResearch } from "./research-file";

export async function getDefaultTreeId(): Promise<string | null> {
  const { rows } = await getPool().query(
    `select id from trees order by created_at asc limit 1`,
  );
  return rows[0]?.id ?? null;
}

// node-postgres devuelve las columnas `date` como objetos Date (en UTC), no strings.
function yearOf(dateFrom: string | Date | null): number | null {
  if (!dateFrom) return null;
  if (dateFrom instanceof Date) return dateFrom.getUTCFullYear();
  return Number(dateFrom.slice(0, 4));
}

/** ¿Quien mira ve todo (puede editar)? Sin sesión, como al correr un script, se asume que no. */
async function viewerSeesAll(): Promise<boolean> {
  try {
    const session = await getSession();
    return !!session && roleCanEdit(session.role);
  } catch {
    return false;
  }
}

/** Cuántas fotos de actas tiene la persona `p.id` que quien mira puede ver. */
const photoCountSql = (canSeeAll: boolean) =>
  `(select count(distinct m.id)::int from media_links ml join media m on m.id = ml.media_id
      where ml.person_id = p.id and m.original_url like '${FICHA_PHOTO_PREFIX}%' and ${photoVisibleSql(canSeeAll)}) as photo_count`;

/** Datos con la forma que espera family-chart: { id, data, rels }. */
export async function getFamilyChartData(treeId: string) {
  // Sin retratos: los enlaces de MyHeritage vencieron. Sí se cuentan las fotos de actas, para marcar las tarjetas.
  const seesAll = await viewerSeesAll();
  const showReview = await viewerCanReview();
  const { rows: persons } = await getPool().query(
    `select p.id, p.sex, p.is_living, p.parents_theory,
            exists (select 1 from events x where x.needs_review and (x.person_id = p.id
              or x.family_id in (select f2.id from families f2 where f2.partner1_id = p.id or f2.partner2_id = p.id))) as needs_review,
            n.given_names, n.surname_pat, n.surname_mat, n.display_name,
            (select date_from from events e where e.person_id = p.id and e.event_type = 'BIRT' order by e.date_from nulls last, e.id limit 1) as birth_from,
            (select date_from from events e where e.person_id = p.id and e.event_type = 'DEAT' order by e.date_from nulls last, e.id limit 1) as death_from,
            (select description from events e where e.person_id = p.id and e.event_type = 'DEAT' order by e.date_from nulls last, e.id limit 1) as death_text,
            (select pl.raw_text from events e join places pl on pl.id = e.place_id
              where e.person_id = p.id and e.event_type = 'BURI' and btrim(pl.raw_text) <> ''
              order by e.date_from nulls last, e.id limit 1) as burial_place,
            ${photoCountSql(seesAll)}
     from persons p
     left join person_names n on n.person_id = p.id and n.is_primary
     where p.tree_id = $1`,
    [treeId],
  );

  const { rows: families } = await getPool().query(
    `select f.id, f.partner1_id, f.partner2_id,
            coalesce(array_agg(fc.child_id) filter (where fc.child_id is not null), '{}') as child_ids
     from families f
     left join family_children fc on fc.family_id = f.id
     where f.tree_id = $1
     group by f.id`,
    [treeId],
  );

  // Año del matrimonio de cada unión: para dibujar las parejas de alguien en el orden en que
  // ocurrieron (y no en el que salieron de la base).
  const { rows: marriages } = await getPool().query(
    `select family_id, min(date_from) as d from events
     where tree_id = $1 and event_type = 'MARR' and family_id is not null group by family_id`,
    [treeId],
  );
  const marrYear = new Map<string, number | null>(marriages.map((r) => [r.family_id as string, yearOf(r.d)]));
  const cards = new Map(persons.map((p) => [p.id as string, cardData(p, showReview)]));

  // Divorcios: la línea entre una pareja que ya terminó se dibuja punteada (ver FamilyTree.tsx). Con dos
  // exparejas las tarjetas quedan en fila y la segunda parece unida a la primera; esto lo aclara.
  const { rows: divorces } = await getPool().query(
    `select family_id, min(date_from) as d, min(date_text) as t from events
     where tree_id = $1 and event_type = 'DIV' and family_id is not null group by family_id`,
    [treeId],
  );
  const divYear = new Map<string, number | null>(
    divorces.map((r) => [r.family_id as string, yearOf(r.d) ?? (/\d{4}/.exec(String(r.t ?? ""))?.[0] ? Number(/\d{4}/.exec(String(r.t))![0]) : null)]),
  );
  const divsOf = new Map<string, { other: string; year: number | null }[]>();
  for (const f of families) {
    if (!divYear.has(f.id as string) || !f.partner1_id || !f.partner2_id) continue;
    for (const [x, y] of [[f.partner1_id, f.partner2_id], [f.partner2_id, f.partner1_id]] as const) {
      divsOf.set(x, [...(divsOf.get(x) ?? []), { other: y, year: divYear.get(f.id as string) ?? null }]);
    }
  }
  for (const [id, list] of divsOf) {
    const card = cards.get(id);
    if (card) (card as { divorced_from?: string[] }).divorced_from = list.map((x) => x.other);
  }
  const yearOfPerson = (id: string) => {
    const d = cards.get(id);
    return d ? (d.birth_year ?? d.est_birth_year ?? null) : null;
  };

  const parentsOf = new Map<string, string[]>();
  const childrenOf = new Map<string, string[]>();
  // pareja -> año de referencia de la unión (matrimonio o primer hijo; Infinity si no se sabe)
  const spousesOf = new Map<string, Map<string, number>>();

  for (const f of families) {
    const partners = [f.partner1_id, f.partner2_id].filter(Boolean) as string[];
    for (const child of f.child_ids as string[]) {
      parentsOf.set(child, [...(parentsOf.get(child) ?? []), ...partners]);
      for (const partner of partners) {
        childrenOf.set(partner, [...(childrenOf.get(partner) ?? []), child]);
      }
    }
    if (partners.length === 2) {
      const [a, b] = partners;
      const years = [marrYear.get(f.id as string) ?? null, ...(f.child_ids as string[]).map(yearOfPerson)].filter(
        (y): y is number => y != null,
      );
      const key = years.length ? Math.min(...years) : Infinity;
      if (!spousesOf.has(a)) spousesOf.set(a, new Map());
      if (!spousesOf.has(b)) spousesOf.set(b, new Map());
      for (const [x, y] of [[a, b], [b, a]] as const) {
        const m = spousesOf.get(x)!;
        m.set(y, Math.min(m.get(y) ?? Infinity, key));
      }
    }
  }
  const orderedSpouses = (id: string) =>
    [...(spousesOf.get(id) ?? new Map<string, number>())].sort((x, y) => x[1] - y[1]).map(([sp]) => sp);

  // Teoría: todo lo que está arriba de un vínculo marcado como teoría (los padres y sus antepasados).
  const theoryAbove = new Set<string>();
  const queue = persons.filter((p) => p.parents_theory).flatMap((p) => parentsOf.get(p.id as string) ?? []);
  while (queue.length) {
    const id = queue.pop()!;
    if (theoryAbove.has(id)) continue;
    theoryAbove.add(id);
    queue.push(...(parentsOf.get(id) ?? []));
  }

  return persons.map((p) => ({
    id: p.id as string,
    data: { ...cards.get(p.id as string)!, theory: theoryAbove.has(p.id as string) },
    rels: {
      parents: parentsOf.get(p.id) ?? [],
      children: childrenOf.get(p.id) ?? [],
      spouses: orderedSpouses(p.id as string),
    },
  }));
}

/** El cementerio para la tarjeta; vacío si no se sabe cuál es (o si fue cremación). */
function cemeteryLabel(raw: string | null | undefined): string {
  const info = raw ? canonicalCemetery(raw, true) : null;
  if (!info || info.kind === "unknown" || info.kind === "not-a-place") return "";
  // Cabe una línea de ~20 letras: sin la comuna ni "Cementerio" si lo que queda sigue diciendo cuál es
  // ("Parque del Recuerdo", pero "Cementerio General" se queda entero). La ficha lo muestra completo.
  const site = info.display.split(",")[0].trim();
  const short = site.replace(/^cementerio\s+/i, "");
  return short.split(/\s+/).length >= 2 ? short : site;
}

/** Lo que muestra la tarjeta de una persona en el árbol. */
function cardData(p: {
  sex: string | null;
  is_living: boolean;
  needs_review?: boolean;
  parents_theory?: boolean;
  given_names: string | null;
  surname_pat: string | null;
  surname_mat: string | null;
  display_name: string | null;
  birth_from: string | Date | null;
  death_from: string | Date | null;
  death_text: string | null;
  burial_place?: string | null;
  photo_count?: number;
}, showReview = false) {
  const birthYear = yearOf(p.birth_from);
  const deathYear = yearOf(p.death_from);
  return {
    gender: p.sex === "F" ? "F" : "M",
    first_name: p.given_names ?? "",
    last_name: [p.surname_pat, p.surname_mat].filter(Boolean).join(" "),
    // Por separado, para proponer los apellidos de un familiar que se agrega.
    surname_pat: p.surname_pat ?? "",
    surname_mat: p.surname_mat ?? "",
    label: p.display_name ?? "(sin nombre)",
    birth_year: birthYear,
    // Sin nacimiento conocido, el año que sale de la edad anotada al morir: solo para ordenar hermanos.
    est_birth_year: (() => {
      const age = approxAgeAtDeath(p.death_text);
      return birthYear == null && deathYear != null && age != null ? deathYear - age : null;
    })(),
    death_year: deathYear,
    // Dónde está sepultado (el nombre del cementerio, sin la comuna repetida ni "Chile"): la tarjeta lo muestra.
    cemetery_label: cemeteryLabel(p.burial_place),
    is_living: p.is_living,
    // Fotos de actas que quien mira puede abrir: la tarjeta lo dice.
    photo_count: p.photo_count ?? 0,
    // Hay un documento por revisar (marca que se prende en la ficha): se señala en la tarjeta.
    needs_review: showReview && Boolean(p.needs_review),
    // Su vínculo con sus padres es una teoría (sin acta); `theory` lo agrega getFamilyChartData para quienes están arriba.
    parents_theory: Boolean(p.parents_theory),
    // Murió siendo niño/a: silueta infantil en la tarjeta. Se calcula por año
    // (no siempre hay día y mes), así que es aproximado; sin nacimiento
    // conocido, por la edad aproximada anotada en su defunción.
    is_child: diedAsChild(birthYear, deathYear, approxAgeAtDeath(p.death_text)),
  };
}

/** La tarjeta de una sola persona, para refrescarla en el árbol después de editarla. */
export async function getPersonCard(treeId: string, personId: string) {
  const seesAll = await viewerSeesAll();
  const showReview = await viewerCanReview();
  const { rows } = await getPool().query(
    `select p.id, p.sex, p.is_living, p.parents_theory,
            exists (select 1 from events x where x.needs_review and (x.person_id = p.id
              or x.family_id in (select f2.id from families f2 where f2.partner1_id = p.id or f2.partner2_id = p.id))) as needs_review,
            n.given_names, n.surname_pat, n.surname_mat, n.display_name,
            (select date_from from events e where e.person_id = p.id and e.event_type = 'BIRT' order by e.date_from nulls last, e.id limit 1) as birth_from,
            (select date_from from events e where e.person_id = p.id and e.event_type = 'DEAT' order by e.date_from nulls last, e.id limit 1) as death_from,
            (select description from events e where e.person_id = p.id and e.event_type = 'DEAT' order by e.date_from nulls last, e.id limit 1) as death_text,
            (select pl.raw_text from events e join places pl on pl.id = e.place_id
              where e.person_id = p.id and e.event_type = 'BURI' and btrim(pl.raw_text) <> ''
              order by e.date_from nulls last, e.id limit 1) as burial_place,
            ${photoCountSql(seesAll)}
     from persons p
     left join person_names n on n.person_id = p.id and n.is_primary
     where p.tree_id = $1 and p.id = $2`,
    [treeId, personId],
  );
  return rows[0] ? cardData(rows[0], showReview) : null;
}

export async function searchPersons(treeId: string, query: string, limit = 30) {
  const patterns = nameSearchPatterns(query);
  if (!patterns.length) return [];
  const { rows } = await getPool().query(
    `select p.id, n.display_name,
            (select date_from from events e where e.person_id = p.id and e.event_type = 'BIRT' order by e.date_from nulls last, e.id limit 1) as birth_from,
            p.is_living,
            (select concat_ws(' y ', n1.display_name, n2.display_name)
             from family_children fc
             join families f on f.id = fc.family_id
             left join person_names n1 on n1.person_id = f.partner1_id and n1.is_primary
             left join person_names n2 on n2.person_id = f.partner2_id and n2.is_primary
             where fc.child_id = p.id limit 1) as parents
     from persons p
     join person_names n on n.person_id = p.id and n.is_primary
     where p.tree_id = $1 and n.search_key like all($2::text[])
     order by n.display_name
     limit $3`,
    [treeId, patterns, limit],
  );
  return rows.map((r) => ({
    id: r.id as string,
    displayName: r.display_name as string,
    birthYear: yearOf(r.birth_from),
    isLiving: r.is_living as boolean,
    parents: (r.parents as string | null) || null,
  }));
}

const BIRTH_YEAR_SQL = `(select date_from from events e where e.person_id = p.id and e.event_type = 'BIRT' order by e.date_from nulls last, e.id limit 1)`;
const DEATH_YEAR_SQL = `(select date_from from events e where e.person_id = p.id and e.event_type = 'DEAT' order by e.date_from nulls last, e.id limit 1)`;

/**
 * Hechos de data/investigacion.json que ya no se muestran para esta persona
 * porque se editaron o borraron en la app. Si la tabla todavía no existe
 * (falta correr `npm run db:migrate`) no hay ninguno.
 */
async function hiddenResearchKeys(personId: string): Promise<Set<string>> {
  try {
    const { rows } = await getPool().query(`select fact_key from research_overrides where person_id = $1`, [personId]);
    return new Set(rows.map((r) => r.fact_key as string));
  } catch (err) {
    if ((err as { code?: string }).code === "42P01") return new Set();
    throw err;
  }
}

const REGION_LABEL: Record<string, string> = {
  "01": "Región de Tarapacá", "02": "Región de Antofagasta", "03": "Región de Atacama", "04": "Región de Coquimbo",
  "05": "Región de Valparaíso", "06": "Región de O'Higgins", "07": "Región del Maule", "08": "Región del Biobío",
  "09": "Región de La Araucanía", "10": "Región de Los Lagos", "11": "Región de Aysén", "12": "Región de Magallanes",
  "13": "Región Metropolitana", "14": "Región de Los Ríos", "15": "Región de Arica y Parinacota", "16": "Región de Ñuble",
};
/** El lugar partido en nombre / comuna / región, para mostrarlo ordenado. */
function placeInfoOf(raw: string | null, normalized: string | null, comunaCode: string | null, regionCode: string | null, lat: unknown = null, lng: unknown = null) {
  const text = (normalized ?? raw ?? "").trim();
  if (!text) return null;
  const comuna = comunaCode ? COMUNAS.find((c) => c[0] === comunaCode) ?? null : null;
  let name = text.replace(/,\s*Chile$/i, "").trim();
  if (comuna && name.toLowerCase().endsWith(`, ${comuna[1].toLowerCase()}`)) name = name.slice(0, -(comuna[1].length + 2)).trim();
  const rc = regionCode ?? comuna?.[2] ?? null;
  const rn = rc ? REGION_NAMES.find((r) => r[0] === rc)?.[1] ?? null : null;
  const point: [number, number] | null = lat != null && lng != null && Number.isFinite(Number(lat)) && Number.isFinite(Number(lng)) ? [Number(lat), Number(lng)] : null;
  return { name, comuna: comuna?.[1] ?? null, region: rn ? REGION_LABEL[rc!] ?? `Región de ${rn}` : null, point };
}

/**
 * El lugar como se muestra en la línea de vida: "Lugar, Comuna, Región" (sin repetir la comuna si el lugar ya es ella).
 * Si no se conoce la comuna, el texto limpio tal como está.
 */
function shownPlace(raw: string | null, normalized: string | null, comunaCode: string | null, regionCode: string | null): string | null {
  const info = placeInfoOf(raw, normalized, comunaCode, regionCode);
  if (!info) return null;
  if (!info.comuna) return uniquePlaceParts(info.name) || null;
  return uniquePlaceParts(info.name, info.comuna, info.region);
}

type ChildRow = { id: string; name: string; sex: string | null; living: boolean };

/**
 * Completa en la ficha de los padres lo registrado en la de cada hijo/a: al "Nacimiento de la hija" le suma el
 * detalle, los padrinos, las fuentes y las fotos, y agrega su bautismo. No copia nada en la base. De un hijo vivo,
 * quien solo lee ve únicamente el año de nacimiento.
 */
async function reflectChildren(
  timeline: TimelineEntry[],
  children: ChildRow[],
  opts: { seesAll: boolean; showReview: boolean; aged: (year: number | null, day?: string | null) => { age: number | null; ageExact: boolean; day: string | null } },
): Promise<void> {
  if (!children.length) return;
  const ids = children.map((c) => c.id);
  const pool = getPool();
  const { rows: events } = await pool.query(
    `select e.id, e.person_id, e.event_type, e.event_subtype, e.date_text, e.description,
            to_char(e.date_from, 'YYYY-MM-DD') as date_from, to_char(e.date_to, 'YYYY-MM-DD') as date_to,
            pl.raw_text as place_text, pl.normalized as place_normalized, pl.comuna_code as place_comuna, pl.region_code as place_region
       from events e left join places pl on pl.id = e.place_id
      where e.person_id = any($1::uuid[]) order by e.date_from nulls last, e.id`,
    [ids],
  );
  const eventIds = events.filter((e) => childEventRole(e.event_type, e.event_subtype)).map((e) => e.id as string);
  const [{ rows: sources }, { rows: people }, { rows: media }] = await Promise.all([
    pool.query(
      `select c.event_id, s.title, s.url, c.transcription as quote from citations c join sources s on s.id = c.source_id
        where c.event_id = any($1::uuid[]) and (s.url is not null or btrim(coalesce(s.title, '')) <> '') order by c.created_at`,
      [eventIds],
    ),
    pool.query(
      `select ep.id, ep.event_id, ep.role, ep.name_text, ep.person_id, n.display_name from event_participants ep
         left join person_names n on n.person_id = ep.person_id and n.is_primary
        where ep.event_id = any($1::uuid[]) order by ep.position`,
      [eventIds],
    ),
    pool.query(
      `select m.id, ml.person_id as owner, m.original_url, m.title, m.transcription, m.source_url,
              array(select el.event_id::text from media_links el where el.media_id = m.id and el.event_id is not null) as event_ids
         from media_links ml join media m on m.id = ml.media_id
        where ml.person_id = any($1::uuid[]) and m.original_url like '${FICHA_PHOTO_PREFIX}%' and ${photoVisibleSql(opts.seesAll)}
        order by m.created_at, m.id`,
      [ids],
    ),
  ]);
  const sourcesFor = (id: string) => sources.filter((s) => s.event_id === id).map((s) => ({ title: s.title ?? s.url, url: s.url as string | null, quote: s.quote as string | null }));
  const peopleFor = (id: string) =>
    people.filter((p) => p.event_id === id).map((p) => ({ role: p.role as string, name: (p.person_id ? (p.display_name ?? p.name_text) : p.name_text) as string, personId: p.person_id as string | null }));

  for (const child of children) {
    const own = events.filter((e) => e.person_id === child.id);
    const born = timeline.findIndex((t) => t.kind === "CHILD_BIRT" && t.person?.id === child.id);
    if (!opts.seesAll && child.living) {
      if (born >= 0) timeline[born] = onlyYear(timeline[born]);
      continue;
    }
    const photos = childPhotosByEvent(
      own.map((e) => ({ id: e.id, type: e.event_type, subtype: e.event_subtype, year: yearOf(e.date_from ?? e.date_to), description: e.description })),
      media.filter((m) => m.owner === child.id) as FactPhoto[],
    );
    const births = own.filter((e) => childEventRole(e.event_type, e.event_subtype) === "birth");
    if (born >= 0 && births.length) {
      const birt = births.find((e) => e.event_type === "BIRT");
      timeline[born] = {
        ...timeline[born],
        ...(birt ? opts.aged(timeline[born].year, preciseDay(birt.date_from, birt.date_to, birt.date_text)) : {}),
        description: births.find((e) => e.event_type === "BIRT")?.description ?? null,
        participants: births.flatMap((e) => peopleFor(e.id)),
        sources: mergeSources(timeline[born].sources, ...births.map((e) => sourcesFor(e.id))),
        photos: births.flatMap((e) => photos.get(e.id) ?? []),
        childEvent: { id: (births.find((e) => e.event_type === "BIRT") ?? births[0]).id as string, person: { id: child.id, name: child.name } },
      };
    }
    for (const e of own.filter((x) => childEventRole(x.event_type, x.event_subtype) === "baptism")) {
      const sortKey: string | null = e.date_from ?? e.date_to;
      const year = yearOf(sortKey);
      timeline.push({
        year,
        yearEnd: null,
        approx: isApproxDate(e.date_text),
        sortKey,
        dateText: displayDateText(e.date_text, year, null),
        kind: "CHILD_BAPM",
        tag: null,
        title: child.sex === "F" ? "Bautismo de la hija" : child.sex === "M" ? "Bautismo del hijo" : "Bautismo de su hijo/a",
        place: shownPlace(e.place_text, e.place_normalized, e.place_comuna, e.place_region),
        description: e.description,
        ...opts.aged(year, preciseDay(e.date_from, e.date_to, e.date_text)),
        person: { id: child.id, name: child.name },
        sources: sourcesFor(e.id),
        participants: peopleFor(e.id),
        photos: photos.get(e.id) ?? [],
        childEvent: { id: e.id as string, person: { id: child.id, name: child.name } },
      });
    }
  }
}

export async function getPersonDetail(treeId: string, personId: string) {
  const showReview = await viewerCanReview();
  const { rows: personRows } = await getPool().query(
    `select p.*, n.display_name, n.given_names, n.surname_pat, n.surname_mat
     from persons p
     left join person_names n on n.person_id = p.id and n.is_primary
     where p.tree_id = $1 and p.id = $2`,
    [treeId, personId],
  );
  const person = personRows[0];
  if (!person) return null;

  const { rows: ownEvents } = await getPool().query(
    `select e.id, e.event_type, e.event_subtype, e.date_text, e.description, e.origin, e.needs_review, e.review_kind, e.review_note,
            to_char(e.date_from, 'YYYY-MM-DD') as date_from,
            to_char(e.date_to, 'YYYY-MM-DD') as date_to,
            pl.raw_text as place_text, pl.normalized as place_normalized,
            pl.comuna_code as place_comuna, pl.region_code as place_region, e.latitude as place_lat, e.longitude as place_lng
     from events e
     left join places pl on pl.id = e.place_id
     where e.person_id = $1
     order by e.date_from nulls last`,
    [personId],
  );

  // Fuentes con enlace citadas en cada hecho (las que se agregan al editar).
  const { rows: eventSources } = await getPool().query(
    `select c.event_id, s.title, s.url, c.transcription as quote
     from citations c join sources s on s.id = c.source_id
     where c.event_id = any($1::uuid[]) and (s.url is not null or btrim(coalesce(s.title, '')) <> '')
     order by c.created_at`,
    [ownEvents.map((e) => e.id)],
  );
  const sourcesOf = new Map<string, TimelineSource[]>();
  for (const r of eventSources) {
    const list = sourcesOf.get(r.event_id) ?? [];
    list.push({ title: r.title ?? r.url, url: r.url, quote: r.quote });
    sourcesOf.set(r.event_id, list);
  }

  // Personas relacionadas con cada hecho propio (padrinos, testigos…):
  // vinculadas (con su nombre actual) o solo su nombre, si no están en el árbol.
  const { rows: participantRows } = await getPool().query(
    `select ep.id, ep.event_id, ep.role, ep.name_text, ep.person_id, n.display_name
     from event_participants ep
     left join person_names n on n.person_id = ep.person_id and n.is_primary
     where ep.event_id = any($1::uuid[])
     order by ep.position`,
    [ownEvents.map((e) => e.id)],
  );
  const participantsOf = new Map<string, { id: string; role: string; name: string; personId: string | null }[]>();
  for (const r of participantRows) {
    const list = participantsOf.get(r.event_id) ?? [];
    list.push({ id: r.id, role: r.role, name: r.person_id ? (r.display_name ?? r.name_text) : r.name_text, personId: r.person_id });
    participantsOf.set(r.event_id, list);
  }

  const { rows: editedBy } = person.edited_by
    ? await getPool().query(`select name from users where id = $1`, [person.edited_by])
    : { rows: [] };

  const seesAll = await viewerSeesAll();
  const { rows: media } = await getPool().query(
    `select m.id, m.original_url, m.title, m.transcription, m.source_url, ml.is_primary,
            array(select el.event_id::text from media_links el where el.media_id = m.id and el.event_id is not null) as event_ids
     from media_links ml join media m on m.id = ml.media_id
     where ml.person_id = $1 and ${photoVisibleSql(seesAll)}
     order by ml.is_primary desc, m.created_at, m.id`,
    [personId],
  );

  const { rows: families } = await getPool().query(
    `select f.id, f.partner1_id, f.partner2_id, f.union_type,
            n1.display_name as partner1_name, n2.display_name as partner2_name,
            p1.sex as partner1_sex, p2.sex as partner2_sex,
            to_char(${DEATH_YEAR_SQL.replace("p.id", "p1.id")}, 'YYYY-MM-DD') as partner1_death,
            to_char(${DEATH_YEAR_SQL.replace("p.id", "p2.id")}, 'YYYY-MM-DD') as partner2_death,
            (select json_build_object('raw', pl.raw_text, 'norm', pl.normalized, 'comuna', pl.comuna_code, 'region', pl.region_code)
               from events e left join places pl on pl.id = e.place_id
               where e.person_id = p1.id and e.event_type = 'DEAT' and pl.id is not null
               order by e.date_from nulls last, e.id limit 1) as partner1_death_place,
            (select json_build_object('raw', pl.raw_text, 'norm', pl.normalized, 'comuna', pl.comuna_code, 'region', pl.region_code)
               from events e left join places pl on pl.id = e.place_id
               where e.person_id = p2.id and e.event_type = 'DEAT' and pl.id is not null
               order by e.date_from nulls last, e.id limit 1) as partner2_death_place,
            (select json_agg(fe order by fe.date_from nulls last)
               from (select e2.id, e2.origin, e2.needs_review, e2.review_kind, e2.review_note, event_type, event_subtype, date_text, date_from, date_to, description,
                            pl2.raw_text as place_text, pl2.normalized as place_normalized,
                            pl2.comuna_code as place_comuna, pl2.region_code as place_region
                     from events e2
                     left join places pl2 on pl2.id = e2.place_id
                     where e2.family_id = f.id) fe
            ) as family_events,
            coalesce(
              (select json_agg(json_build_object(
                 'id', c.id, 'name', cn.display_name, 'sex', c.sex, 'living', c.is_living,
                 'approx_text', fc.approx_birth_text,
                 'approx_from', to_char(fc.approx_birth_from, 'YYYY-MM-DD'),
                 'birth_from', ${BIRTH_YEAR_SQL.replace("p.id", "c.id")},
                 'birth_place', (select pl3.raw_text from events e3 left join places pl3 on pl3.id = e3.place_id
                                 where e3.person_id = c.id and e3.event_type = 'BIRT'
                                 order by e3.date_from nulls last, e3.id limit 1),
                 'birth_place_normalized', (select pl3.normalized from events e3 left join places pl3 on pl3.id = e3.place_id
                                 where e3.person_id = c.id and e3.event_type = 'BIRT'
                                 order by e3.date_from nulls last, e3.id limit 1),
                 'birth_place_comuna', (select pl3.comuna_code from events e3 left join places pl3 on pl3.id = e3.place_id
                                 where e3.person_id = c.id and e3.event_type = 'BIRT'
                                 order by e3.date_from nulls last, e3.id limit 1),
                 'birth_place_region', (select pl3.region_code from events e3 left join places pl3 on pl3.id = e3.place_id
                                 where e3.person_id = c.id and e3.event_type = 'BIRT'
                                 order by e3.date_from nulls last, e3.id limit 1),
                 'birth_sources', (select coalesce(json_agg(json_build_object(
                                     'title', coalesce(s4.title, s4.url), 'url', s4.url, 'quote', cit4.transcription
                                   ) order by cit4.created_at), '[]'::json)
                                   from citations cit4
                                   join sources s4 on s4.id = cit4.source_id
                                   where cit4.event_id = (
                                     select e3b.id from events e3b
                                     where e3b.person_id = c.id and e3b.event_type = 'BIRT'
                                     order by e3b.date_from nulls last, e3b.id limit 1
                                   ) and (s4.url is not null or btrim(coalesce(s4.title, '')) <> ''))
               ) order by ${BIRTH_YEAR_SQL.replace("p.id", "c.id")} nulls last)
               from family_children fc
               join persons c on c.id = fc.child_id
               left join person_names cn on cn.person_id = c.id and cn.is_primary
               where fc.family_id = f.id),
              '[]'
            ) as children
     from families f
     left join persons p1 on p1.id = f.partner1_id
     left join person_names n1 on n1.person_id = p1.id and n1.is_primary
     left join persons p2 on p2.id = f.partner2_id
     left join person_names n2 on n2.person_id = p2.id and n2.is_primary
     where f.tree_id = $1 and (f.partner1_id = $2 or f.partner2_id = $2)`,
    [treeId, personId],
  );

  // Las fuentes y personas relacionadas de los hechos de familia (matrimonio…)
  // se cargan aparte: sus ids recién se conocen tras traer las familias.
  const familyEventIds: string[] = families.flatMap((f) => (f.family_events ?? []).map((fe: { id: string }) => fe.id));
  if (familyEventIds.length) {
    const { rows: familySources } = await getPool().query(
      `select c.event_id, s.title, s.url, c.transcription as quote
       from citations c join sources s on s.id = c.source_id
       where c.event_id = any($1::uuid[]) and (s.url is not null or btrim(coalesce(s.title, '')) <> '')
       order by c.created_at`,
      [familyEventIds],
    );
    for (const r of familySources) {
      const list = sourcesOf.get(r.event_id) ?? [];
      list.push({ title: r.title ?? r.url, url: r.url, quote: r.quote });
      sourcesOf.set(r.event_id, list);
    }

    const { rows: familyParticipantRows } = await getPool().query(
      `select ep.id, ep.event_id, ep.role, ep.name_text, ep.person_id, n.display_name
       from event_participants ep
       left join person_names n on n.person_id = ep.person_id and n.is_primary
       where ep.event_id = any($1::uuid[])
       order by ep.position`,
      [familyEventIds],
    );
    for (const r of familyParticipantRows) {
      const list = participantsOf.get(r.event_id) ?? [];
      list.push({ id: r.id, role: r.role, name: r.person_id ? (r.display_name ?? r.name_text) : r.name_text, personId: r.person_id });
      participantsOf.set(r.event_id, list);
    }
  }

  const { rows: asChild } = await getPool().query(
    `select n1.display_name as parent1_name, n2.display_name as parent2_name
     from family_children fc
     join families f on f.id = fc.family_id
     left join persons p1 on p1.id = f.partner1_id
     left join person_names n1 on n1.person_id = p1.id and n1.is_primary
     left join persons p2 on p2.id = f.partner2_id
     left join person_names n2 on n2.person_id = p2.id and n2.is_primary
     where fc.child_id = $1`,
    [personId],
  );

  const birt = ownEvents.find((e) => e.event_type === "BIRT");
  const birthYear = birt ? yearOf(birt.date_from) : null;
  const birth = { year: birthYear, day: birt ? preciseDay(birt.date_from, birt.date_to, birt.date_text) : null };

  // La edad que tenía en un hecho y, si se sabe hasta el día, la fecha del hecho.
  const aged = (year: number | null, day: string | null = null) => {
    const age = ageBetween(birth, { year, day });
    return { age: age?.years ?? null, ageExact: age?.exact ?? false, day };
  };

  const timeline: TimelineEntry[] = [];

  for (const e of ownEvents) {
    // "antes de 1900" solo trae fecha final: igual sirve para ubicar el hecho.
    const sortKey: string | null = e.date_from ?? e.date_to;
    const year = yearOf(sortKey);
    const yearEnd = e.date_from ? rangeEnd(year, e.date_to) : null;
    timeline.push({
      year,
      yearEnd,
      approx: isApproxDate(e.date_text),
      sortKey,
      dateText: displayDateText(e.date_text, year, yearEnd),
      kind: e.event_type,
      ...describeEvent(e.event_type, e.event_subtype, e.description),
      place: shownPlace(e.place_text, e.place_normalized, e.place_comuna, e.place_region),
      placeInfo: placeInfoOf(e.place_text, e.place_normalized, e.place_comuna, e.place_region, e.place_lat, e.place_lng),
      ...(e.event_type === "BIRT" ? { age: null, day: preciseDay(e.date_from, e.date_to, e.date_text) } : aged(year, preciseDay(e.date_from, e.date_to, e.date_text))),
      person: null,
      sources: sourcesOf.get(e.id) ?? [],
      // El hecho tal como se carga en el formulario de edición.
      manual: e.origin === "manual",
      needsReview: showReview && Boolean(e.needs_review),
      reviewNote: showReview ? ((e.review_note as string | null) ?? null) : null,
      participants: participantsOf.get(e.id) ?? [],
      edit: {
        id: e.id,
        research: null,
        form: {
          type: e.event_type,
          subtype: e.event_subtype ?? "",
          date: dateForEditing(e.date_text),
          place: e.place_text ?? "",
          text: e.description ?? "",
          sourceTitle: sourcesOf.get(e.id)?.find((x) => x.url)?.title ?? "",
          sourceUrl: sourcesOf.get(e.id)?.find((x) => x.url)?.url ?? "",
          sourceQuote: sourcesOf.get(e.id)?.find((x) => x.url)?.quote ?? "",
          participants: (participantsOf.get(e.id) ?? []).map((p) => ({ role: p.role, name: p.name, personId: p.personId })),
          review: showReview ? ((e.review_kind as string | null) ?? "") : "",
          reviewNote: showReview ? ((e.review_note as string | null) ?? "") : "",
          point: pointText(e.place_lat, e.place_lng),
        },
      },
    });
  }

  for (const f of families) {
    const isPartner1 = f.partner1_id === personId;
    const spouseName = isPartner1 ? f.partner2_name : f.partner1_name;
    const spouseId = isPartner1 ? f.partner2_id : f.partner1_id;
    const spouseSex = isPartner1 ? f.partner2_sex : f.partner1_sex;
    const spouseDeath: string | null = isPartner1 ? f.partner2_death : f.partner1_death;
    const spouseDeathPlace: { raw: string | null; norm: string | null; comuna: string | null; region: string | null } | null =
      (isPartner1 ? f.partner2_death_place : f.partner1_death_place) ?? null;
    const spouse = spouseName && spouseId ? { id: spouseId, name: spouseName } : null;

    for (const fe of f.family_events ?? []) {
      const sortKey: string | null = fe.date_from ?? fe.date_to;
      const year = yearOf(sortKey);
      const yearEnd = fe.date_from ? rangeEnd(year, fe.date_to) : null;
      const label = eventLabel(fe.event_type, fe.event_subtype);
      timeline.push({
        year,
        yearEnd,
        approx: isApproxDate(fe.date_text),
        sortKey,
        dateText: displayDateText(fe.date_text, year, yearEnd),
        kind: fe.event_type,
        tag: null,
        title: spouse ? `${label} con` : label,
        place: shownPlace(fe.place_text, fe.place_normalized, fe.place_comuna, fe.place_region),
        description: fe.description,
        ...aged(year, preciseDay(fe.date_from, fe.date_to, fe.date_text)),
        person: spouse,
        sources: sourcesOf.get(fe.id) ?? [],
        manual: fe.origin === "manual",
        needsReview: showReview && Boolean(fe.needs_review),
        reviewNote: showReview ? ((fe.review_note as string | null) ?? null) : null,
        participants: participantsOf.get(fe.id) ?? [],
        // Es de la pareja, no de una sola persona: se puede editar desde la
        // ficha de cualquiera de los dos (lo decide saveFicha, no esto).
        edit: {
          id: fe.id,
          research: null,
          form: {
            type: fe.event_type,
            subtype: fe.event_subtype ?? "",
            date: dateForEditing(fe.date_text),
            place: fe.place_text ?? "",
            text: fe.description ?? "",
            sourceTitle: sourcesOf.get(fe.id)?.find((x) => x.url)?.title ?? "",
            sourceUrl: sourcesOf.get(fe.id)?.find((x) => x.url)?.url ?? "",
            sourceQuote: sourcesOf.get(fe.id)?.find((x) => x.url)?.quote ?? "",
            participants: (participantsOf.get(fe.id) ?? []).map((p) => ({ role: p.role, name: p.name, personId: p.personId })),
            review: showReview ? ((fe.review_kind as string | null) ?? "") : "",
            reviewNote: showReview ? ((fe.review_note as string | null) ?? "") : "",
          },
        },
      });
    }

    for (const c of f.children ?? []) {
      // Sin nacimiento propio vale la fecha tentativa anotada acá (solo en la
      // ficha de los padres; el hijo/a no la tiene).
      const own: string | null = c.birth_from;
      const approxText: string | null = own ? null : (c.approx_text ?? null);
      const sortKey: string | null = own ?? (approxText ? c.approx_from : null);
      const year = yearOf(sortKey);
      timeline.push({
        year,
        yearEnd: null,
        approx: Boolean(approxText),
        sortKey,
        dateText: approxText ? displayDateText(approxText, year) : null,
        kind: "CHILD_BIRT",
        tag: null,
        title: c.sex === "F" ? "Nacimiento de la hija" : c.sex === "M" ? "Nacimiento del hijo" : "Nacimiento de su hijo/a",
        place: shownPlace(c.birth_place ?? null, c.birth_place_normalized ?? null, c.birth_place_comuna ?? null, c.birth_place_region ?? null),
        description: null,
        ...aged(year),
        person: { id: c.id, name: c.name },
        sources: (c.birth_sources ?? []).map((s: { title: string | null; url: string; quote: string | null }) => ({
          title: s.title ?? s.url,
          url: s.url,
          quote: s.quote,
        })),
        // Para anotar o corregir la fecha tentativa: solo si el hijo/a no tiene la suya.
        childApprox: own ? null : { childId: c.id, date: dateForEditing(approxText) },
      });
    }

    if (spouseDeath) {
      const year = yearOf(spouseDeath);
      timeline.push({
        year,
        yearEnd: null,
        approx: false,
        sortKey: spouseDeath,
        dateText: null,
        kind: "SPOUSE_DEAT",
        tag: null,
        title: spouseSex === "F" ? "Fallecimiento de la esposa" : "Fallecimiento del esposo",
        place: spouseDeathPlace ? shownPlace(spouseDeathPlace.raw, spouseDeathPlace.norm, spouseDeathPlace.comuna, spouseDeathPlace.region) : null,
        description: null,
        ...aged(year),
        person: spouse,
        sources: [],
      });
    }
  }

  await reflectChildren(timeline, families.flatMap((f) => (f.children ?? []) as ChildRow[]), { seesAll, showReview, aged });

  // Hechos investigados (tabla research_files): se suman a lo que viene
  // del GEDCOM y pueden reemplazar un hecho suyo por una versión mejor contada.
  const facts = person.gedcom_uid ? (await loadResearch(treeId)).byUid.get(person.gedcom_uid) ?? [] : [];
  const related = new Map<string, { id: string; name: string }>();
  const relatedUids = facts.map((f) => f.withUid).filter((uid): uid is string => uid != null);
  if (relatedUids.length) {
    const { rows } = await getPool().query(
      `select p.id, p.gedcom_uid, n.display_name
       from persons p
       left join person_names n on n.person_id = p.id and n.is_primary
       where p.tree_id = $1 and p.gedcom_uid = any($2::text[])`,
      [treeId, relatedUids],
    );
    for (const r of rows) related.set(r.gedcom_uid, { id: r.id, name: r.display_name });
  }
  const merged = applyResearch(timeline, facts, {
    birthYear,
    birthDay: birth.day,
    personByUid: (uid) => related.get(uid) ?? null,
    hidden: facts.length ? await hiddenResearchKeys(personId) : undefined,
    editForm: researchFactForm,
  });

  // Quien solo lee no ve los datos de las personas vivas (ver privacy.ts).
  return limitLiving({
    id: person.id,
    displayName: person.display_name,
    sex: person.sex,
    isLiving: person.is_living,
    /** Quien mira puede marcar hechos «por revisar» (solo administradores). */
    canReview: showReview,
    livingReason: person.living_reason,
    given: (person.given_names as string | null) ?? "",
    surnamePat: (person.surname_pat as string | null) ?? "",
    surnameMat: (person.surname_mat as string | null) ?? "",
    notes: (person.notes as string | null) ?? "",
    edited: person.edited_at
      ? { at: (person.edited_at as Date).toISOString(), by: (editedBy[0]?.name as string | undefined) ?? null }
      : null,
    timeline: sortTimeline(merged),
    media,
    familiesAsPartner: families,
    parents: asChild[0] ?? null,
    parentsTheory: Boolean(person.parents_theory),
    theoryNote: (person.theory_note as string | null) ?? null,
  }, seesAll);
}

/**
 * Solo los vínculos (padres, hijos, parejas) de todas las personas, sin tarjetas ni fechas: lo justo para
 * calcular cercanías (closeness.ts) rápido, por ejemplo en cada tecla del buscador.
 */
export async function getRelationGraph(treeId: string): Promise<{ id: string; rels: { parents: string[]; children: string[]; spouses: string[] } }[]> {
  const pool = getPool();
  const { rows: persons } = await pool.query(`select id from persons where tree_id = $1`, [treeId]);
  const { rows: fams } = await pool.query(
    `select f.partner1_id, f.partner2_id, coalesce(array_agg(fc.child_id) filter (where fc.child_id is not null), '{}') as kids
     from families f left join family_children fc on fc.family_id = f.id
     where f.tree_id = $1 group by f.id`,
    [treeId],
  );
  const map = new Map<string, { id: string; rels: { parents: string[]; children: string[]; spouses: string[] } }>(
    persons.map((r) => [r.id as string, { id: r.id as string, rels: { parents: [], children: [], spouses: [] } }]),
  );
  for (const f of fams) {
    const partners = [f.partner1_id, f.partner2_id].filter((x): x is string => Boolean(x) && map.has(x));
    for (const a of partners) {
      for (const b of partners) if (a !== b && !map.get(a)!.rels.spouses.includes(b)) map.get(a)!.rels.spouses.push(b);
      for (const k of f.kids as string[]) {
        if (!map.has(k)) continue;
        if (!map.get(a)!.rels.children.includes(k)) map.get(a)!.rels.children.push(k);
        if (!map.get(k)!.rels.parents.includes(a)) map.get(k)!.rels.parents.push(a);
      }
    }
  }
  return [...map.values()];
}
