/**
 * Séptima carga: una generación más arriba en las tres líneas de San Felipe de Aconcagua (ficha por ficha del
 * Árbol Familiar de FamilySearch, 8 nov 2026). Hay que haber corrido antes cargar-zamora-6 con --apply.
 *  - Manuel Mendiola Morales: Fernando Mendiola y Alfonsa Rosa Morales
 *  - Tadea Herrera: Germana Herrera (madre; padre desconocido)
 *  - Isabel Muñoz: Ascencio Muñoz Lazo y Bartola Galdames Ibaceta
 *  - Francisco Ahumada: Laureano Ahumada y Juana Ortega
 * Además, el matrimonio de cuatro parejas (como hecho del marido). Todo con el enlace a la ficha de FamilySearch.
 * OJO: el Árbol Familiar es colaborativo, no un acta original; por eso cada nota lo dice y pide confirmar con el acta.
 * Se puede correr más de una vez: salta a quien ya tenga padres y los hechos ya cargados.
 *
 *   npm run db:cargar-zamora-7            (solo muestra qué haría)
 *   npm run db:cargar-zamora-7 -- --apply (escribe)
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
const TITULO = "Árbol Familiar de FamilySearch (colaborativo; no es un acta original)";
const SUB = "Ficha en el Árbol Familiar de FamilySearch";
const AVISO = " Dato del Árbol Familiar de FamilySearch, no de un acta propia: falta confirmar con el registro original.";

type Padre = { given: string; pat: string; mat: string; sex: "M" | "F"; nota: string; ficha: string; date: string; text: string };
type Hijo = { nombres: string[]; etiqueta: string; padres: Padre[] };
type Boda = { nombres: string[]; etiqueta: string; date: string; text: string; ficha: string };

const HIJOS: Hijo[] = [
  {
    nombres: ["Manuel Mendiola Morales", "Manuel Mendiola"], etiqueta: "Manuel Mendiola Morales",
    padres: [
      { given: "Fernando", pat: "Mendiola", mat: "", sex: "M", ficha: "GSX1-NCL", date: "c. 1752",
        text: "Según el árbol de FamilySearch (GSX1-NCL) nació hacia 1752 y residía en la Catedral de San Felipe Apóstol. Casado con Alfonsa Rosa Morales (el árbol no da fecha de matrimonio). No tiene padres en el árbol.",
        nota: "Padre de Manuel Mendiola Morales según el árbol de FamilySearch (GSX1-NCL)." + AVISO },
      { given: "Alfonsa Rosa", pat: "Morales", mat: "", sex: "F", ficha: "GSXB-YLV", date: "22 de marzo de 1780",
        text: "Según el árbol de FamilySearch (GSXB-YLV) nació hacia 1754 y fue sepultada el 22 de marzo de 1780 en San Felipe. Madre de Josefa, Antonia, Manuel y Vicente Mendiola Morales. No tiene padres en el árbol.",
        nota: "Madre de Manuel Mendiola Morales según el árbol de FamilySearch (GSXB-YLV)." + AVISO },
    ],
  },
  {
    nombres: ["Tadea Herrera"], etiqueta: "Tadea Herrera",
    padres: [
      { given: "Germana", pat: "Herrera", mat: "", sex: "F", ficha: "9F4G-LLQ", date: "",
        text: "Según el árbol de FamilySearch (9F4G-LLQ) es la madre de Tadea Herrera; el padre figura como desconocido. Sin fechas en la ficha.",
        nota: "Madre de Tadea Herrera según el árbol de FamilySearch (9F4G-LLQ). Padre desconocido." + AVISO },
    ],
  },
  {
    nombres: ["Isabel Muñoz", "María Isabel Muñoz", "Isabel Muñoz Galdames"], etiqueta: "Isabel Muñoz",
    padres: [
      { given: "Ascencio", pat: "Muñoz", mat: "Lazo", sex: "M", ficha: "LH14-3ZP", date: "c. 1700",
        text: "Según el árbol de FamilySearch (LH14-3ZP) nació hacia 1700; casado con Bartola Galdames Ibaceta, con 10 hijos, entre ellos María Isabel Muñoz Galdames (bautizada el 14 de agosto de 1738 en San Felipe).",
        nota: "Padre de Isabel Muñoz (Muñoz Galdames) según el árbol de FamilySearch (LH14-3ZP)." + AVISO },
      { given: "Bartola", pat: "Galdames", mat: "Ibaceta", sex: "F", ficha: "96YZ-J97", date: "1704",
        text: "Según el árbol de FamilySearch (96YZ-J97) vivió de 1704 a 1790; casada con Ascencio Muñoz Lazo, con 10 hijos. Ojo con el apellido Galdames: puede tener relación con la línea Galdames de Natividad Galdames Mandiola, pero es solo una hipótesis, sin confirmar.",
        nota: "Madre de Isabel Muñoz (Muñoz Galdames) según el árbol de FamilySearch (96YZ-J97). Apellido Galdames: posible relación con Natividad Galdames, sin confirmar." + AVISO },
    ],
  },
  {
    nombres: ["Francisco Ahumada", "Francisco Ahumada Ortega"], etiqueta: "Francisco Ahumada",
    padres: [
      { given: "Laureano", pat: "Ahumada", mat: "", sex: "M", ficha: "LYKR-VQ7", date: "c. 1705",
        text: "Según el árbol de FamilySearch (LYKR-VQ7) nació hacia 1705; casado con Juana Ortega. Padre de Francisco Ahumada Ortega (bautizado el 17 de febrero de 1733 en San Felipe).",
        nota: "Padre de Francisco Ahumada (Ahumada Ortega) según el árbol de FamilySearch (LYKR-VQ7)." + AVISO },
      { given: "Juana", pat: "Ortega", mat: "", sex: "F", ficha: "LYKR-VQ8", date: "c. 1708",
        text: "Según el árbol de FamilySearch (LYKR-VQ8) nació hacia 1708; casada con Laureano Ahumada. Madre de Francisco Ahumada Ortega (bautizado el 17 de febrero de 1733 en San Felipe).",
        nota: "Madre de Francisco Ahumada (Ahumada Ortega) según el árbol de FamilySearch (LYKR-VQ8)." + AVISO },
    ],
  },
];

const BODAS: Boda[] = [
  { nombres: ["Manuel Mendiola Morales", "Manuel Mendiola"], etiqueta: "Manuel Mendiola Morales y Tadea Herrera", date: "2 de julio de 1817", ficha: "L5F6-97B",
    text: "Casó con Tadea Herrera, según el árbol de FamilySearch (L5F6-97B y MVGP-VB9; sin acta propia)." },
  { nombres: ["Norberto Lobo"], etiqueta: "Norberto Lobo e Isabel Muñoz", date: "28 de abril de 1764", ficha: "G3QL-6YK",
    text: "Casó con María Isabel Muñoz Galdames en San Felipe, según el árbol de FamilySearch (G3QL-6YK y LH14-ZMM; sin acta propia). Tuvieron 10 hijos, entre ellos José Andrés Lobo Muñoz." },
  { nombres: ["Andrés Lobo", "Andres Lobo", "José Andrés Lobo Muñoz"], etiqueta: "Andrés Lobo y Buena Ventura Ahumada", date: "6 de mayo de 1805", ficha: "LH14-G53",
    text: "Casó con Buena Ventura Ahumada Herrera en San Felipe, según el árbol de FamilySearch (LH14-G53 y LH14-GY6; sin acta propia). Tuvieron 8 hijos, entre ellos María de los Santos Lobos Ahumada (1811–1843)." },
  { nombres: ["Francisco Ahumada", "Francisco Ahumada Ortega"], etiqueta: "Francisco Ahumada y Narcisa Herrera", date: "1766", ficha: "LBP2-CV2",
    text: "Casó con Narcisa Herrera en San Felipe, según el árbol de FamilySearch (LBP2-CV2 y LH14-YCN; sin acta propia). Tuvieron 12 hijos, entre ellos Buena Ventura Ahumada Herrera (bautizada el 25 de febrero de 1781)." },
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

type Ev = { subtype: string; date: string; text: string; ficha: string };
const evForm = (e: Ev) => ({
  type: "EVEN", subtype: e.subtype, date: e.date, place: SF, text: e.text,
  sourceUrl: FICHA(e.ficha), sourceTitle: TITULO, sourceQuote: "", participants: [],
});

async function yaTiene(personId: string, e: Ev): Promise<boolean> {
  const { rows } = await pool.query(
    `select 1 from citations ci join sources s on s.id = ci.source_id join events ev on ev.id = ci.event_id
     where ev.person_id = $1 and s.url = $2 and ev.event_type = 'EVEN' limit 1`, [personId, FICHA(e.ficha)]);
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
    if (!hijoId) { console.log(`! No encontré a ${h.etiqueta}: se salta. ¿Corriste cargar-zamora-6 con --apply?`); continue; }
    const { rows: yaPadres } = await pool.query(
      `select 1 from family_children fc join families f on f.id = fc.family_id
       where fc.child_id = $1 and (f.partner1_id is not null or f.partner2_id is not null) limit 1`, [hijoId]);
    if (yaPadres.length) { console.log("= ya tiene padres en el árbol: se salta (revísalos a mano)"); c.saltados++; continue; }
    for (const p of h.padres) {
      const person = { given: p.given, surnamePat: p.pat, surnameMat: p.mat, sex: p.sex, isLiving: false, notes: p.nota };
      const ev: Ev = { subtype: SUB, date: p.date, text: p.text, ficha: p.ficha };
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

  console.log("\n— Matrimonios (hecho del marido)");
  for (const b of BODAS) {
    const id = await buscar(...b.nombres);
    if (!id) { console.log(`! No encontré a ${b.etiqueta}: se salta.`); continue; }
    const ev: Ev = { subtype: "Matrimonio (según árbol de FamilySearch)", date: b.date, text: b.text + AVISO, ficha: b.ficha };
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
  if (!APPLY) console.log("Si está bien, corre de nuevo con: npm run db:cargar-zamora-7 -- --apply");
  await pool.end();
}
main().catch((e) => { console.error("ERROR:", e?.message || e); process.exit(1); });
