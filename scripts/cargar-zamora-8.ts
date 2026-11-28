/**
 * Octava carga: otra generación más arriba (fichas del Árbol Familiar de FamilySearch, 8 nov 2026).
 * Hay que haber corrido antes cargar-zamora-7 con --apply.
 *  - Ascencio Muñoz Lazo: Agustín Muñoz López e Isabel Lazo Roco (casados el 1 nov 1695, Los Andes)
 *  - Bartola Galdames Ibaceta: Pedro Pablo Galdames de Silva y Francisca Ibaceta Arroyo
 *  - Narcisa Herrera: Margarita Herrera (padre desconocido)
 * Además: el matrimonio de Agustín e Isabel (hecho del marido) y el testamento de Bartola (1747-1748).
 * Todo con el enlace a la ficha. El Árbol Familiar es colaborativo, no un acta original: cada nota lo dice.
 * Se puede correr más de una vez: salta a quien ya tenga padres y los hechos ya cargados.
 *
 *   npm run db:cargar-zamora-8            (solo muestra qué haría)
 *   npm run db:cargar-zamora-8 -- --apply (escribe)
 *   Opcional: --correo tu@correo.cl
 */
import dotenv from "dotenv";
import { getPool } from "../src/lib/db/pool";
import { addRelative } from "../src/lib/data/relatives";
import { createEvent } from "../src/lib/data/edit";
import { validateEvent, validatePerson } from "../src/lib/edit";

dotenv.config({ path: ".env.local", quiet: true });
dotenv.config({ quiet: true });

const APPLY = process.argv.includes("--apply");
const mailIdx = process.argv.indexOf("--correo");
const MAIL = mailIdx > 0 ? process.argv[mailIdx + 1] : null;
const FICHA = (id: string) => `https://www.familysearch.org/es/tree/person/details/${id}`;
const SF = "San Felipe, Aconcagua, Chile";
const LA = "Los Andes, Aconcagua, Chile";
const TITULO = "Árbol Familiar de FamilySearch (colaborativo; no es un acta original)";
const SUB = "Ficha en el Árbol Familiar de FamilySearch";
const AVISO = " Dato del Árbol Familiar de FamilySearch, no de un acta propia: falta confirmar con el registro original.";

type Padre = { given: string; pat: string; mat: string; sex: "M" | "F"; nota: string; ficha: string; date: string; place: string; text: string };
type Hijo = { nombres: string[]; etiqueta: string; padres: Padre[] };
type Hecho = { nombres: string[]; etiqueta: string; subtype: string; date: string; place: string; text: string; ficha: string };

const HIJOS: Hijo[] = [
  {
    nombres: ["Ascencio Muñoz Lazo"], etiqueta: "Ascencio Muñoz Lazo",
    padres: [
      { given: "Agustín", pat: "Muñoz", mat: "López", sex: "M", ficha: "9JT4-T7H", date: "c. 1675", place: LA,
        text: "Según el árbol de FamilySearch (9JT4-T7H) nació hacia 1675. Casado con Isabel Lazo Roco el 1 de noviembre de 1695 en Los Andes; 5 hijos, entre ellos Ascencio Muñoz Lazo (bautizado el 24 de febrero de 1700 en Santa Rosa de los Andes).",
        nota: "Padre de Ascencio Muñoz Lazo según el árbol de FamilySearch (9JT4-T7H)." + AVISO },
      { given: "Isabel", pat: "Lazo", mat: "Roco", sex: "F", ficha: "9JT4-RHD", date: "c. 1677", place: LA,
        text: "Según el árbol de FamilySearch (9JT4-RHD) nació hacia 1677. Casada con Agustín Muñoz López el 1 de noviembre de 1695 en Los Andes; 5 hijos, entre ellos Ascencio Muñoz Lazo.",
        nota: "Madre de Ascencio Muñoz Lazo según el árbol de FamilySearch (9JT4-RHD)." + AVISO },
    ],
  },
  {
    nombres: ["Bartola Galdames Ibaceta"], etiqueta: "Bartola Galdames Ibaceta",
    padres: [
      { given: "Pedro Pablo", pat: "Galdames", mat: "de Silva", sex: "M", ficha: "9JT4-9QD", date: "1667-1715", place: LA,
        text: "Según el árbol de FamilySearch (9JT4-9QD) vivió de 1667 a 1715. Casado con Francisca Ibaceta Arroyo; 12 hijos, entre ellos Bartola Galdames Ibaceta (bautizada el 14 de enero de 1704 en Santa Rosa de los Andes). Apellido Galdames: posible relación con la línea de Natividad Galdames, sin confirmar.",
        nota: "Padre de Bartola Galdames Ibaceta según el árbol de FamilySearch (9JT4-9QD). Apellido Galdames: posible relación con Natividad Galdames, sin confirmar." + AVISO },
      { given: "Francisca", pat: "Ibaceta", mat: "Arroyo", sex: "F", ficha: "GHYG-VL7", date: "c. 1679", place: LA,
        text: "Según el árbol de FamilySearch (GHYG-VL7) nació hacia 1679. Casada con Pedro Pablo Galdames de Silva; 12 hijos, entre ellos Bartola Galdames Ibaceta.",
        nota: "Madre de Bartola Galdames Ibaceta según el árbol de FamilySearch (GHYG-VL7)." + AVISO },
    ],
  },
  {
    nombres: ["Narcisa Herrera"], etiqueta: "Narcisa Herrera",
    padres: [
      { given: "Margarita", pat: "Herrera", mat: "", sex: "F", ficha: "MZSR-191", date: "c. 1729", place: SF,
        text: "Según el árbol de FamilySearch (MZSR-191) nació hacia 1729; es la madre de Narcisa Herrera (bautizada el 12 de febrero de 1749 en San Felipe). El padre figura como desconocido.",
        nota: "Madre de Narcisa Herrera según el árbol de FamilySearch (MZSR-191). Padre desconocido." + AVISO },
    ],
  },
];

const HECHOS: Hecho[] = [
  { nombres: ["Agustín Muñoz López"], etiqueta: "Agustín Muñoz López e Isabel Lazo Roco", subtype: "Matrimonio (según árbol de FamilySearch)",
    date: "1 de noviembre de 1695", place: LA, ficha: "9JT4-T7H",
    text: "Casó con Isabel Lazo Roco en Los Andes, según el árbol de FamilySearch (9JT4-T7H y 9JT4-RHD; sin acta propia)." + AVISO },
  { nombres: ["Bartola Galdames Ibaceta"], etiqueta: "Bartola Galdames Ibaceta (testamento)", subtype: "Testamento (según árbol de FamilySearch)",
    date: "16 de mayo de 1748", place: SF, ficha: "96YZ-J97",
    text: "Según el árbol de FamilySearch (96YZ-J97): su marido, Ascencio Muñoz Lazo, le otorgó poder para testar el 3 de abril de 1747 y ella hizo su testamento el 16 de mayo de 1748. Fue albacea y tutora y curadora de sus hijos menores. Murió y fue sepultada el 21 de septiembre de 1790 en San Felipe. El árbol no cita la fuente del testamento; podría estar en archivos notariales." + AVISO },
];

const pool = getPool();
let treeId = "";
let actor = { id: "", name: "" };
const c = { personas: 0, hechos: 0, saltados: 0 };

async function buscar(...nombres: string[]): Promise<string | null> {
  for (const n of nombres) {
    const { rows } = await pool.query(
      `select p.id from persons p join person_names pn on pn.person_id = p.id
       where p.tree_id = $1 and lower(pn.display_name) = lower($2) group by p.id`, [treeId, n]);
    if (rows.length > 1) throw new Error(`Hay ${rows.length} personas llamadas "${n}". Revisa el árbol.`);
    if (rows.length === 1) return rows[0].id as string;
  }
  return null;
}

type Ev = { subtype: string; date: string; place: string; text: string; ficha: string };
const evForm = (e: Ev) => ({
  type: "EVEN", subtype: e.subtype, date: e.date, place: e.place, text: e.text,
  sourceUrl: FICHA(e.ficha), sourceTitle: TITULO, sourceQuote: "", participants: [],
});

async function yaTiene(personId: string, e: Ev): Promise<boolean> {
  const { rows } = await pool.query(
    `select 1 from citations ci join sources s on s.id = ci.source_id join events ev on ev.id = ci.event_id
     where ev.person_id = $1 and s.url = $2 and ev.event_type = 'EVEN' and ev.event_subtype = $3 limit 1`,
    [personId, FICHA(e.ficha), e.subtype]);
  return rows.length > 0;
}

async function main() {
  const { rows: trees } = await pool.query(`select id from trees order by created_at limit 1`);
  treeId = trees[0].id as string;
  const { rows: users } = MAIL
    ? await pool.query(`select id, name from users where lower(email) = lower($1)`, [MAIL])
    : await pool.query(`select id, name from users order by created_at limit 1`);
  if (!users[0]) throw new Error("No encontré el usuario. Usa --correo tu@correo.");
  actor = { id: users[0].id as string, name: users[0].name as string };
  console.log(`${APPLY ? "ESCRIBIENDO" : "SIMULACRO (no escribe)"} como ${actor.name}\n`);

  for (const h of HIJOS) {
    console.log(`— Padres de ${h.etiqueta}`);
    const hijoId = await buscar(...h.nombres);
    if (!hijoId) { console.log(`! No encontré a ${h.etiqueta}: se salta. ¿Corriste cargar-zamora-7 con --apply?`); continue; }
    const { rows: yaPadres } = await pool.query(
      `select 1 from family_children fc join families f on f.id = fc.family_id
       where fc.child_id = $1 and (f.partner1_id is not null or f.partner2_id is not null) limit 1`, [hijoId]);
    if (yaPadres.length) { console.log("= ya tiene padres en el árbol: se salta (revísalos a mano)"); c.saltados++; continue; }
    for (const p of h.padres) {
      const person = { given: p.given, surnamePat: p.pat, surnameMat: p.mat, sex: p.sex, isLiving: false, notes: p.nota };
      const ev: Ev = { subtype: SUB, date: p.date, place: p.place, text: p.text, ficha: p.ficha };
      const v = validatePerson(person);
      const ve = validateEvent(evForm(ev));
      if (!v.ok || !ve.ok) throw new Error(`Datos inválidos en ${p.given}: ${JSON.stringify(!v.ok ? v.errors : !ve.ok ? ve.errors : "")}`);
      console.log(`+ ${p.sex === "M" ? "padre" : "madre"}: ${p.given} ${p.pat}${p.mat ? " " + p.mat : ""} (ficha ${FICHA(p.ficha)})`);
      c.personas++; c.hechos++;
      if (!APPLY) continue;
      const r = await addRelative(treeId, { relation: "parent", of: hijoId, person }, actor);
      if (!r.ok) throw new Error(`${p.given}: ${r.error} ${JSON.stringify(r.errors ?? {})}`);
      const e = await createEvent(treeId, r.id, evForm(ev), actor);
      if (!e.ok) throw new Error(`${p.given} (hecho): ${e.error} ${JSON.stringify(e.errors ?? {})}`);
    }
  }

  console.log("\n— Hechos sueltos");
  for (const b of HECHOS) {
    const id = await buscar(...b.nombres);
    if (!id) { console.log(`! No encontré a ${b.etiqueta}: se salta (los padres de Ascencio se crean arriba con --apply; vuelve a correrlo).`); continue; }
    const ev: Ev = { subtype: b.subtype, date: b.date, place: b.place, text: b.text, ficha: b.ficha };
    const ve = validateEvent(evForm(ev));
    if (!ve.ok) throw new Error(`Hecho inválido de ${b.etiqueta}: ${JSON.stringify(ve.errors)}`);
    if (await yaTiene(id, ev)) { console.log(`= ${b.etiqueta}: ya cargado`); c.saltados++; continue; }
    console.log(`+ ${b.etiqueta}: ${b.date} (ficha ${FICHA(b.ficha)})`);
    c.hechos++;
    if (!APPLY) continue;
    const e = await createEvent(treeId, id, evForm(ev), actor);
    if (!e.ok) throw new Error(`${b.etiqueta} (hecho): ${e.error} ${JSON.stringify(e.errors ?? {})}`);
  }

  console.log(`\n${APPLY ? "Listo" : "Haría"}: ${c.personas} personas nuevas, ${c.hechos} hechos nuevos, ${c.saltados} saltados.`);
  if (!APPLY) console.log("Si está bien, corre de nuevo con: npm run db:cargar-zamora-8 -- --apply");
  await pool.end();
}
main().catch((e) => { console.error("ERROR:", e?.message || e); process.exit(1); });
