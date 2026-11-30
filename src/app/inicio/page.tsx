import type { Metadata } from "next";
import Link from "next/link";
import LinkSelf from "@/components/LinkSelf";
import InicioSearch from "@/components/InicioSearch";
import Brota from "@/components/Brota";
import HistoriasFamilia from "@/components/HistoriasFamilia";
import SectionHeader from "@/components/SectionHeader";
import { requireSession } from "@/lib/auth/session";
import { getFamilyChartData } from "@/lib/data/tree";
import { getFamilyOnDates, todayInChile, type FamilyDateItem } from "@/lib/data/today";
import { getLinkedPersonId } from "@/lib/data/users";
import { getPersonFacts } from "@/lib/data/origins";
import { collectAncestors } from "@/lib/origins";
import { closeness, grandparentsOf } from "@/lib/closeness";
import { PORTADA } from "@/lib/portada-contenido";
import { nameKey, withoutTheory } from "@/lib/data/theory";
import { getPool } from "@/lib/db/pool";

export const metadata: Metadata = { title: "Inicio · Archivo Zamora Balcázar" };
export const dynamic = "force-dynamic";

const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const MONTH_FULL = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
/** "Inmaculada Concepción, Maipo, Buin, Maipo, Chile" → "Inmaculada Concepción, Maipo, Buin": sin repetidos y sin el país. */
const shortPlace = (label: string) => {
  const parts = [...new Set(label.split(",").map((p) => p.trim()).filter(Boolean))];
  return (parts.length > 1 ? parts.filter((p) => p.toLowerCase() !== "chile") : parts).join(", ");
};

function Names({ people }: { people: { id: string; name: string }[] }) {
  return (
    <>
      {people.map((p, i) => (
        <span key={p.id}>
          {i > 0 && (i === people.length - 1 ? " y " : ", ")}
          <Link href={`/persona/${p.id}`} className="relative z-10 py-3 underline decoration-2 underline-offset-4 hover:text-teja">
            {p.name}
          </Link>
        </span>
      ))}
    </>
  );
}

function sentence(it: FamilyDateItem, selfId?: string | null) {
  const date = <span className="sr-only"> (el {it.day} de {MONTH_FULL[it.month - 1]})</span>;
  const people = <Names people={it.people} />;
  const place = it.place ? ` en ${shortPlace(it.place)}` : "";
  switch (it.kind) {
    case "cumple":
      if (selfId && it.people.length === 1 && it.people[0].id === selfId) return <>Tu cumpleaños: cumples {plural(it.years, "año", "años")}{date}</>;
      return <>{people} cumple {plural(it.years, "año", "años")}{date}</>;
    case "nace":
      return <>{it.years === 0 ? "Hoy nació" : `Hace ${plural(it.years, "año", "años")} nació`} {people}{place}{date}</>;
    case "muere":
      return <>Recordamos a {people}, que falleció hace {plural(it.years, "año", "años")}{place}{date}</>;
    case "casan":
      return <>Hace {plural(it.years, "año", "años")} se casaron {people}{place}{date}</>;
  }
}

const TILE: Record<FamilyDateItem["kind"], string> = {
  cumple: "bg-trigo text-ink",
  nace: "bg-parra text-adobe",
  muere: "bg-burdeos text-adobe",
  casan: "bg-teja text-adobe",
};

const whenLabel = (inDays: number) => (inDays === 0 ? "Hoy" : inDays === 1 ? "Mañana" : `En ${inDays} días`);

/** La fecha más cercana, en grande bajo el buscador: es lo primero que vale la pena leer. */
function NextDate({ it, far, selfId }: { it: FamilyDateItem; far: boolean; selfId?: string | null }) {
  const mine = Boolean(selfId) && it.people.length === 1 && it.people[0].id === selfId;
  return (
    <section aria-label="La fecha más cercana" className="al-tarjeta relative flex max-w-xl items-center gap-5 rounded-2xl border-2 border-ink bg-white p-5 sm:p-6">
      <span
        className={`al-estampa grid h-24 w-24 shrink-0 place-items-center rounded-full border-4 border-double border-adobe text-center leading-none sm:h-28 sm:w-28 ${TILE[it.kind]}`}
        style={{ animationDelay: "80ms" }}
        aria-hidden="true"
      >
        <span>
          <span className="block font-maquina text-[2.25rem]">{it.day}</span>
          <span className="block text-[1.125rem] font-bold uppercase">{MONTHS[it.month - 1]}</span>
        </span>
      </span>
      <Link href={`/persona/${it.people[0].id}`} tabIndex={-1} aria-hidden="true" className="absolute inset-0 rounded-2xl" />
      <div className="min-w-0">
        <h2 className="font-slab text-[1.75rem] font-bold leading-tight text-burdeos">{whenLabel(it.inDays)}</h2>
        {far && <p className="zb-apoyo">Familia extendida</p>}
        <p className="mt-1 text-[1.25rem] leading-snug">{sentence(it, selfId)}</p>
        {mine && <p className="zb-apoyo mt-2">{it.day} de {MONTH_FULL[it.month - 1]}</p>}
      </div>
    </section>
  );
}

const EMPTY_SPAN: Record<number, string> = { 2: "sm:col-span-2", 3: "sm:col-span-2 lg:col-span-3", 4: "sm:col-span-2 lg:col-span-4" };

function DateRow({ it, today, i, far = false, selfId, forceShow = false }: { it: FamilyDateItem; today: boolean; i: number; next?: boolean; far?: boolean; selfId?: string | null; forceShow?: boolean }) {
  const when = whenLabel(it.inDays);
  return (
    <li className={`${i >= 4 && !forceShow ? "hidden" : "flex"} al-tarjeta relative items-center gap-4 rounded-2xl border-2 bg-white p-4 hover:border-ink ${today ? "border-ink" : "border-line"}`}>
      <span
        style={{ animationDelay: `${120 + Math.min(i, 3) * 70}ms` }}
        className={`al-estampa grid h-[4.5rem] w-[4.5rem] shrink-0 place-items-center rounded-full border-4 border-double border-adobe text-center leading-none ${TILE[it.kind]}`}
        aria-hidden="true"
      >
        <span>
          <span className="block font-maquina text-[1.25rem]">{it.day}</span>
          <span className="block text-base font-bold uppercase">{MONTHS[it.month - 1]}</span>
        </span>
      </span>
      {/* Toda la tarjeta es tocable; los nombres siguen siendo enlaces propios. */}
      <Link href={`/persona/${it.people[0].id}`} tabIndex={-1} aria-hidden="true" className="absolute inset-0 rounded-2xl" />
      <div className="min-w-0">
        <p className="zb-apoyo font-bold !text-burdeos">
          {when}
          {far && <span className="font-normal !text-gris"> · familia extendida</span>}
        </p>
        <p className="zb-texto">{sentence(it, selfId)}</p>
      </div>
    </li>
  );
}

export default async function InicioPage() {
  const session = await requireSession();
  const treeId = session.treeId;
  const today = todayInChile();
  const [chart, selfId, allItems, facts, recentRows] = await Promise.all([
    getFamilyChartData(treeId),
    getLinkedPersonId(session.user.id),
    getFamilyOnDates(treeId, today, 30),
    getPersonFacts(treeId),
    // Quiénes se sumaron al archivo en el último mes (para "Novedades").
    getPool()
      .query(`select id from persons where tree_id = $1 and created_at > now() - interval '30 days' order by created_at desc`, [treeId])
      .then((r) => r.rows.map((x) => x.id as string))
      .catch(() => [] as string[]),
  ]);

  const first = session.user.name.trim().split(/\s+/)[0] ?? "";
  const dateLabel = new Intl.DateTimeFormat("es-CL", { weekday: "long", day: "numeric", month: "long", timeZone: "America/Santiago" }).format(
    new Date(`${today}T12:00:00-03:00`),
  );

  const byId = new Map(
    chart.map((c) => [
      c.id,
      { id: c.id, label: c.data.label, gender: c.data.gender, birth: c.data.birth_year ?? null, death: c.data.death_year ?? null, living: Boolean(c.data.is_living), rels: c.rels },
    ]),
  );
  const me = selfId ? byId.get(selfId) : undefined;
  // Teoría (arriba de un vínculo sin confirmar): se ve en el árbol, pero aquí no se cuenta como hecho, ni en las
  // cifras de la línea directa, ni en las novedades.
  const theoryIds = new Set(chart.filter((c) => c.data.theory).map((c) => c.id));
  const theoryNames = new Set(chart.filter((c) => c.data.theory).map((c) => nameKey(c.data.label)));

  // Con 400 personas, las fechas parten por la familia cercana: línea directa y parientes cercanos de quien mira.
  // Sin vínculo con el árbol (todavía no dice quién es), se muestran todas.
  const closePeople = selfId
    ? new Map(chart.map((c) => [c.id, { id: c.id, rels: { parents: c.rels.parents ?? [], children: c.rels.children ?? [], spouses: c.rels.spouses ?? [] } }]))
    : null;
  const isClose = (it: FamilyDateItem) =>
    !closePeople || !selfId || it.people.some((p) => {
      const c = closeness(closePeople, selfId, p.id);
      return c != null && c.level !== "otro";
    });
  // La familia cercana tiene pocas fechas exactas (unas 2 cada dos semanas): se mira un mes adelante y, si
  // quedan menos de 3, se completa con familia extendida de las próximas cuatro semanas. Los cumpleaños de
  // personas vivas son solo de la familia cercana.
  const close = allItems.filter(isClose);
  const far = close.length >= 3 ? [] : allItems.filter((i) => !isClose(i) && i.kind !== "cumple" && i.inDays < 30).slice(0, 3 - close.length);
  const farSet = new Set(far);
  const items = [...close, ...far].sort((a, b) => a.inDays - b.inDays);
  const todayItems = items.filter((i) => i.inDays === 0);
  // Entre las fechas que vienen, no más de 2 fallecimientos: seis seguidas con tres muertes pesan.
  let deaths = 0;
  const soon = items
    .filter((i) => i.inDays > 0)
    .filter((i) => i.kind !== "muere" || ++deaths <= 2)
    .slice(0, 12);

  // La más cercana va aparte, bajo el buscador, y no se repite en la lista. Si es la única, queda en la lista.
  const dated = [...todayItems, ...soon];
  const featured = dated.length > 1 ? dated[0] : null;
  const listed = featured ? dated.slice(1) : dated;
  const listTitle = listed[0]?.inDays === 0 ? "Hoy en la familia" : "Próximos 30 días en la familia";

  // Tus cuatro ramas: por cada abuelo/a, cuánto conocemos hacia atrás.
  type Rama = { id: string; name: string; count: number; gens: number; oldest: { name: string; year: number; place: string | null } | null };
  const direct = me
    ? collectAncestors(me.id, chart.map((c) => ({ id: c.id, data: c.data, rels: c.rels })), facts).filter((a) => !a.lateral && !theoryIds.has(a.id))
    : [];
  const originOf = new Map(direct.map((a) => [a.id, a.origin]));
  const ramas: Rama[] = [];
  if (me) {
    const gmap = new Map(chart.map((c) => [c.id, { id: c.id, rels: { parents: c.rels.parents ?? [], children: c.rels.children ?? [], spouses: c.rels.spouses ?? [] } }]));
    for (const gid of grandparentsOf(gmap, me.id)) {
      const seen = new Map<string, number>([[gid, 0]]);
      let frontier = [gid];
      let gens = 0;
      while (frontier.length) {
        const next: string[] = [];
        for (const id of frontier) for (const par of byId.get(id)?.rels.parents ?? []) if (!seen.has(par) && !theoryIds.has(par)) { seen.set(par, (seen.get(id) ?? 0) + 1); next.push(par); }
        if (next.length) gens++;
        frontier = next;
      }
      let oldest: Rama["oldest"] = null;
      for (const id of seen.keys()) {
        const q = byId.get(id);
        if (q?.birth && (!oldest || q.birth < oldest.year)) {
          const o = originOf.get(id);
          oldest = { name: q.label, year: q.birth, place: o && o.kind !== "none" ? shortPlace(o.label) : null };
        }
      }
      ramas.push({ id: gid, name: byId.get(gid)?.label ?? "", count: seen.size - 1, gens, oldest });
    }
  }

  const minBirth = direct.length ? Math.min(...direct.map((a) => byId.get(a.id)?.birth ?? Infinity)) : Infinity;

  // Tu línea en una frase: cuántos antepasados y desde cuándo.
  // El año más antiguo sale de las ramas (que recorren todos los padres) y de la línea directa: el menor de los dos.
  const ramaYears = ramas.map((r) => r.oldest?.year).filter((y): y is number => typeof y === "number");
  const oldestAll = Math.min(minBirth, ...ramaYears);
  const oldestYear = Number.isFinite(oldestAll) ? oldestAll : null;
  const knownRamas = ramas.filter((r) => r.count > 0);
  const emptyRamas = ramas.filter((r) => r.count === 0);
  // Una columna por abuelo o abuela: la tarjeta "Por descubrir" ocupa tantas como ramas junta.
  const ramaCols = Math.min(knownRamas.length + emptyRamas.length, 4);
  const emptySpan = knownRamas.length % 4 === 0 ? 4 : Math.min(emptyRamas.length, 4 - (knownRamas.length % 4));
  // Las guías se miden contra la rama que llega más atrás: así se comparan de un vistazo.
  const maxGens = Math.max(1, ...knownRamas.map((r) => Math.min(r.gens, 16)));

  // Novedades: quién se sumó este mes, primero los de tu línea directa.
  const directSet = new Set(direct.map((a) => a.id));
  const relOf = new Map(direct.map((a) => [a.id, a.relation]));
  const recentConfirmed = recentRows.filter((id) => !theoryIds.has(id));
  const recentMineAll = recentConfirmed.filter((id) => directSet.has(id));
  const recentMine = recentMineAll.slice(0, 4);
  const recentMineRest = recentMineAll.length - recentMine.length;
  // "tu bisabuelo" ayuda; "tu antepasado de la generación 12" no: para esos se dice cuántas generaciones atrás.
  const shortRel = (id: string) => {
    const r = relOf.get(id);
    return r && !/generaci/.test(r) ? `tu ${r}` : null;
  };
  const recentGens = recentMineAll.map((id) => direct.find((a) => a.id === id)?.generation ?? 0).filter(Boolean);
  const hallazgos = withoutTheory(PORTADA.hallazgos, theoryNames).slice(0, 2);

  return (
    <div className="zb album min-h-screen text-ink [color-scheme:light]">
      <SectionHeader current="inicio" hideSearch />

      <header className="relative">
        <div className="mx-auto grid max-w-[88rem] gap-10 px-4 pb-8 pt-8 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-start lg:gap-14 lg:pb-12 lg:pt-12">
          <div>
            <h1 className="font-slab text-[2.75rem] font-bold leading-[1.05] sm:text-6xl">Hola, {first}.</h1>
            <p className="zb-texto mt-2 max-w-xl text-gris">
              {dateLabel.charAt(0).toUpperCase() + dateLabel.slice(1)}.{" "}
              {me && direct.length > 0
                ? `Tu familia está aquí: ${direct.length} antepasados${oldestYear ? `, desde ${oldestYear}` : ""}. Busca a alguien o recorre el árbol.`
                : "Este es el archivo de tu familia. Busca a alguien o recorre el árbol."}
            </p>

            <div className="relative z-20 mt-6 max-w-xl rounded-2xl bg-trigo p-4">
              <InicioSearch />
            </div>
            <div className="mt-4 flex max-w-xl flex-wrap items-center gap-x-5 gap-y-2">
              <Link
                href="/"
                className="group al-mueve inline-flex min-h-14 items-center justify-center gap-3 rounded-full border-4 border-burdeos bg-teja px-8 py-2 text-[1.25rem] font-bold text-adobe hover:bg-burdeos"
              >
                Ir al árbol <span aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-1">→</span>
              </Link>
              {me && (
                <Link href={`/persona/${me.id}`} className="inline-flex min-h-12 items-center px-1 py-2 text-[1.125rem] font-bold underline decoration-2 underline-offset-4 hover:text-teja">
                  Ver mi ficha
                </Link>
              )}
            </div>
          </div>

          {/* La fecha más cercana, al lado del saludo; las demás van después de las historias. */}
          {featured && (
            <div className="lg:pt-2">
              <NextDate it={featured} far={farSet.has(featured)} selfId={selfId} />
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-[88rem] space-y-12 px-4 pb-14 pt-4 sm:px-6">
        {/* Primero quién eres: sin eso, el archivo no puede hablarte de tu familia. */}
        {!me && (
          <section aria-label="¿Quién eres en el árbol?" className="rounded-3xl border-2 border-ink bg-white p-6 sm:p-8">
            <h2 className="al-titulo al-regla">¿Quién eres en el árbol?</h2>
            <p className="zb-texto mt-3 max-w-2xl text-gris">
              Búscate por tu nombre. Así el archivo puede decirte qué parentesco tienes con cada persona y mostrarte tu propia línea de antepasados.
            </p>
            <div className="mt-5 max-w-lg">
              <LinkSelf />
            </div>
          </section>
        )}

        {/* Lo principal del archivo: las historias, justo después del buscador. */}
        <section aria-label="Historias de tu familia">
          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
            <h2 className="al-titulo al-regla">Historias de {me ? "tu" : "la"} familia</h2>
            <Link href="/historias" className="inline-flex min-h-12 items-center text-[1.125rem] font-bold underline decoration-2 underline-offset-4 hover:text-teja">
              Ver todas
            </Link>
          </div>
          <div className="mt-5">
            <HistoriasFamilia selfId={selfId ?? null} people={chart} />
          </div>
        </section>

        {listed.length > 0 && (
          <section aria-label={listTitle}>
            <h2 className="al-titulo al-regla">{listTitle}</h2>
            <ul className="mt-5 grid gap-4 lg:grid-cols-2">
              {listed.map((it, i) => (
                <DateRow key={i} it={it} today={it.inDays === 0} i={i} far={farSet.has(it)} selfId={selfId} />
              ))}
            </ul>
            {/* Se ven 4 y el resto queda a un toque: nada desaparece sin avisar. */}
            {listed.length > 4 && (
              <details className="group mt-4">
                <summary className="inline-flex min-h-12 cursor-pointer list-none items-center rounded-full border-2 border-ink bg-white px-6 text-[1.125rem] font-bold [&::-webkit-details-marker]:hidden">
                  <span className="group-open:hidden">{listed.length === 5 ? "Ver la otra fecha" : `Ver las otras ${listed.length - 4} fechas`}</span>
                  <span className="hidden group-open:inline">Ocultar</span>
                </summary>
                <ul className="al-aparece mt-4 grid gap-4 lg:grid-cols-2">
                  {listed.slice(4).map((it, i) => (
                    <DateRow key={i} it={it} today={it.inDays === 0} i={0} far={farSet.has(it)} selfId={selfId} forceShow />
                  ))}
                </ul>
              </details>
            )}
          </section>
        )}

        {me && ramas.length > 0 && (
          <section aria-label="De dónde vienes">
            <h2 className="al-titulo al-regla">De dónde vienes</h2>
            <p className="zb-texto mt-2 max-w-2xl text-gris">Una rama por cada abuelo o abuela. Toca una para abrir el árbol en esa persona.</p>
            <Brota className={`mt-5 grid gap-4 sm:grid-cols-2 ${ramaCols >= 4 ? "lg:grid-cols-4" : ramaCols === 3 ? "lg:grid-cols-3" : ""}`}>
              {knownRamas.map((r, n) => (
                <li key={r.id}>
                  <Link
                    href={`/?persona=${r.id}`}
                    className="al-tarjeta group flex h-full flex-col rounded-2xl border-2 border-ink bg-white p-5 hover:border-teja"
                  >
                    <h3 className="font-slab text-[1.25rem] font-bold leading-tight sm:min-h-[4.5rem]">
                      <span className="block font-body text-base text-burdeos">Rama de</span>
                      {r.name}
                    </h3>
                    {/* El título reserva dos líneas de nombre: así el año y la guía quedan a la misma altura. */}
                    <div className="pt-3">
                      {r.oldest && (
                        <p className="flex items-baseline gap-2">
                          <span className="zb-apoyo">Llega a</span>
                          <span className="font-maquina text-[2.25rem] leading-none text-burdeos">{r.oldest.year}</span>
                        </p>
                      )}
                      {/* Guía de parra: una hoja por generación conocida. La cantidad va escrita abajo. */}
                      <div className="al-guia mt-3" style={{ "--rama": `${n * 120}ms`, width: `${(Math.min(r.gens, 16) / maxGens) * 100}%` } as React.CSSProperties} aria-hidden="true">
                        {Array.from({ length: Math.min(r.gens, 16) }, (_, i) => (
                          <span key={i} className="al-nudo">
                            <span className="al-hoja" style={{ "--i": i } as React.CSSProperties} />
                          </span>
                        ))}
                      </div>
                      <p className="mt-3 text-[1.0625rem] font-bold">
                        {plural(r.count, "antepasado", "antepasados")} en {plural(r.gens, "generación", "generaciones")}
                      </p>
                    </div>
                    {r.oldest && (
                      <p className="zb-apoyo mt-1">
                        Nacimiento de {r.oldest.name}
                        {r.oldest.place ? `, ${r.oldest.place}` : ""}.
                      </p>
                    )}
                    <span className="mt-auto inline-flex items-center gap-2 pt-3 text-base font-bold underline decoration-2 underline-offset-4 group-hover:text-teja">
                      Ver en el árbol
                      <svg aria-hidden="true" viewBox="0 0 20 20" className="al-flecha h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M3 10h13M11 5l5 5-5 5" />
                      </svg>
                    </span>
                  </Link>
                </li>
              ))}
              {emptyRamas.length > 0 && (
                // Las ramas sin antepasados ocupan su lugar junto a las demás: se ve que son parte de las cuatro.
                <li className={`flex flex-col rounded-2xl border-2 border-dashed border-ink/50 p-5 ${EMPTY_SPAN[emptySpan] ?? ""}`}>
                  <p className="text-base font-bold text-burdeos">Por descubrir</p>
                  <ul className={`mt-1 grid gap-x-5 gap-y-2 ${emptySpan >= 2 ? "sm:grid-cols-2" : ""}`}>
                    {emptyRamas.map((r) => (
                      <li key={r.id}>
                        <h3 className="font-slab text-[1.25rem] font-bold leading-tight">
                          <span className="block font-body text-base font-normal text-gris">Rama de</span>
                          <Link href={`/persona/${r.id}`} className="inline-block py-1 underline decoration-2 underline-offset-4 hover:text-teja">
                            {r.name}
                          </Link>
                        </h3>
                      </li>
                    ))}
                  </ul>
                  <p className="zb-texto mt-4">
                    Todavía no hay antepasados en el archivo. Si sabes de dónde venían sus padres, cómo se llamaban o tienes fotos o papeles, cuéntaselo a quien administra el archivo: es lo que más falta.
                  </p>
                </li>
              )}
            </Brota>
          </section>
        )}

        {(recentConfirmed.length > 0 || hallazgos.length > 0) && (
          <section aria-label="Novedades del archivo">
            <h2 className="al-titulo al-regla">Novedades del archivo</h2>
            {recentConfirmed.length > 0 && (
              <p className="zb-texto mt-3 max-w-5xl">
                Este mes se {recentConfirmed.length === 1 ? "sumó 1 persona" : `sumaron ${recentConfirmed.length} personas`} al archivo
                {recentMine.length > 0 ? (
                  <>
                    , {recentMineAll.length === 1 ? "una" : recentMineAll.length} de tu línea directa:{" "}
                    {recentMine.map((id, i) => (
                      <span key={id}>
                        {i > 0 && (i === recentMine.length - 1 && !recentMineRest ? " y " : ", ")}
                        <Link href={`/persona/${id}`} className="font-bold underline decoration-2 underline-offset-4 hover:text-teja">
                          {byId.get(id)?.label}
                        </Link>
                        {shortRel(id) ? ` (${shortRel(id)})` : ""}
                      </span>
                    ))}
                    {recentMineRest > 0 ? ` y ${plural(recentMineRest, "más", "más")}` : ""}
                    {recentGens.length && !recentMine.some((id) => shortRel(id))
                      ? `, de hace ${Math.min(...recentGens) === Math.max(...recentGens) ? Math.min(...recentGens) : `${Math.min(...recentGens)} a ${Math.max(...recentGens)}`} generaciones`
                      : ""}
                    .
                  </>
                ) : (
                  "."
                )}
              </p>
            )}
            {hallazgos.length > 0 && (
              <ul className="mt-5 grid gap-4 md:grid-cols-2">
                {hallazgos.map((h, i) => (
                  // En el teléfono, uno solo: dos historias largas seguidas empujan todo lo demás muy abajo.
                  <li key={h.titulo} className={`rounded-2xl border-2 border-line bg-white p-5 ${i > 0 ? "hidden md:block" : ""}`}>
                    <p className="font-slab text-[1.25rem] font-bold leading-tight">{h.titulo}</p>
                    <p className="zb-texto mt-2">{h.texto}</p>
                    <p className="zb-apoyo mt-3 font-bold !text-burdeos">
                      Año {h.anio} · encontrado en {h.cuando.toLowerCase()}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

      </main>

      <footer className="mx-auto max-w-[88rem] px-4 pb-10 sm:px-6">
        <div className="alero-tejas rotate-180 opacity-60" aria-hidden="true" />
        <p className="zb-apoyo mt-3 text-center">Archivo Zamora Balcázar · Hecho en familia</p>
      </footer>
    </div>
  );
}
