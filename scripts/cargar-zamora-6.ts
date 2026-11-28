/**
 * Sexta carga: padres de tres antepasados que hoy no tienen a nadie arriba (investigación 21 oct y 1 nov 2026):
 *  - Santos Mandiola ("Maria Mandiola" en el árbol): Manuel Mendiola Morales y Tadea Herrera
 *  - Andrés Lobo: Norberto Lobo e Isabel Muñoz
 *  - Ventura Navarrete: Francisco Ahumada (Aumada en el acta) y Narcisa Herrera
 * Cada padre/madre lleva un hecho "Mencionado en el bautizo de su hijo/a" con el enlace de FamilySearch.
 * Usa addRelative / createEvent: queda en Administración → Historial de cambios.
 * Se puede correr más de una vez: salta a quien ya tenga padres, y a los hechos ya cargados.
 *
 *   npm run db:cargar-zamora-6            (solo muestra qué haría)
 *   npm run db:cargar-zamora-6 -- --apply (escribe)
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
const FS = (id: string) => `https://www.familysearch.org/ark:/61903/1:1:${id}`;
const SF = "San Felipe, Aconcagua, Chile";
const BAU = "Chile, bautismos, 1585-1932 (FamilySearch)";

type Padre = {
  given: string; pat: string; mat: string; sex: "M" | "F"; nota: string;
  hecho: { date: string; text: string; sourceUrl: string; sourceTitle: string };
};
type Hijo = { nombres: string[]; etiqueta: string; padres: Padre[] };

const HIJOS: Hijo[] = [
  {
    nombres: ["Maria Mandiola", "María Mandiola", "Santos Mandiola", "María de los Santos Mendiola Herrera"],
    etiqueta: "Santos Mandiola",
    padres: [
      { given: "Manuel", pat: "Mendiola", mat: "Morales", sex: "M",
        nota: "Padre de María de los Santos Mendiola (Santos Mandiola). El segundo apellido, Morales, viene del árbol de FamilySearch (L5F6-97B, n. c. 1790), no del acta. Casado con Tadea Herrera el 2 de julio de 1817 según ese árbol (sin fuente propia).",
        hecho: { date: "11 de julio de 1819", text: "Nombrado como padre en el bautizo de María de los Santos (nacida en noviembre de 1818) en San Felipe: Manuel Mendiola y Tadea Urtubia/Herrera (el índice las lee distinto).", sourceUrl: FS("FJQ7-GMZ"), sourceTitle: BAU } },
      { given: "Tadea", pat: "Herrera", mat: "", sex: "F",
        nota: "Madre de María de los Santos Mendiola. El índice del bautizo la lee \"Urtubia\" en un registro (6D8D-NNGF) y \"Herrera\" en otro; el árbol de FamilySearch tiene a Tadea Herrera (MVGP-VB9). Apellido por confirmar.",
        hecho: { date: "11 de julio de 1819", text: "Nombrada como madre en el bautizo de María de los Santos en San Felipe.", sourceUrl: FS("FJQ7-GMZ"), sourceTitle: BAU } },
    ],
  },
  {
    nombres: ["Andrés Lobo", "Andres Lobo", "José Andrés Lobo Muñoz"],
    etiqueta: "Andrés Lobo",
    padres: [
      { given: "Norberto", pat: "Lobo", mat: "", sex: "M",
        nota: "Padre de José Andrés Lobo (bautizado el 30 de noviembre de 1781 en San Felipe; escrito Norverto Lovo).",
        hecho: { date: "30 de noviembre de 1781", text: "Nombrado como padre en el bautizo de Joseph Andrés Lovo en San Felipe (escrito Norverto Lovo). Se asume que ese Andrés es el padre de Lorenza Lobo: coinciden nombre, lugar y los hijos del árbol; el acta no lo dice.", sourceUrl: FS("FJT3-C9R"), sourceTitle: BAU } },
      { given: "Isabel", pat: "Muñoz", mat: "", sex: "F",
        nota: "Madre de José Andrés Lobo (escrita Ysavel Muños en el bautizo de 1781).",
        hecho: { date: "30 de noviembre de 1781", text: "Nombrada como madre en el bautizo de Joseph Andrés Lovo en San Felipe (escrita Ysavel Muños).", sourceUrl: FS("FJT3-C9R"), sourceTitle: BAU } },
    ],
  },
  {
    nombres: ["Ventura Navarrete", "Buenaventura Ahumada Herrera"],
    etiqueta: "Ventura Navarrete",
    padres: [
      { given: "Francisco", pat: "Ahumada", mat: "", sex: "M",
        nota: "Padre de Ventura (inscrita como Buenaventura Aumada, bautizada el 25 de febrero de 1781 en San Felipe). El acta escribe Aumada; en el árbol de FamilySearch ella es Buena Ventura Ahumada Herrera (LH14-GY6). El apellido de la familia (Navarrete o Ahumada) sigue sin resolver.",
        hecho: { date: "25 de febrero de 1781", text: "Nombrado como padre en el bautizo de Buenaventura Aumada (Ahumada) en San Felipe.", sourceUrl: FS("FJTS-ZH7"), sourceTitle: BAU } },
      { given: "Narcisa", pat: "Herrera", mat: "", sex: "F",
        nota: "Madre de Ventura (inscrita como Buenaventura Aumada, bautizada el 25 de febrero de 1781 en San Felipe).",
        hecho: { date: "25 de febrero de 1781", text: "Nombrada como madre en el bautizo de Buenaventura Aumada (Ahumada) en San Felipe.", sourceUrl: FS("FJTS-ZH7"), sourceTitle: BAU } },
    ],
  },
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

const evForm = (p: Padre) => ({
  type: "EVEN", subtype: "Mencionado en el bautizo de su hijo/a", date: p.hecho.date, place: SF, text: p.hecho.text,
  sourceUrl: p.hecho.sourceUrl, sourceTitle: p.hecho.sourceTitle, sourceQuote: "", participants: [],
});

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
    if (!hijoId) { console.log(`! No encontré a ${h.etiqueta} (probé ${h.nombres.join(", ")}): se salta.`); continue; }
    const { rows: yaPadres } = await pool.query(
      `select 1 from family_children fc join families f on f.id = fc.family_id
       where fc.child_id = $1 and (f.partner1_id is not null or f.partner2_id is not null) limit 1`, [hijoId]);
    if (yaPadres.length) { console.log("= ya tiene padres en el árbol: se salta (revísalos a mano)"); c.saltados++; continue; }

    for (const p of h.padres) {
      const person = { given: p.given, surnamePat: p.pat, surnameMat: p.mat, sex: p.sex, isLiving: false, notes: p.nota };
      const v = validatePerson(person);
      const ve = validateEvent(evForm(p));
      if (!v.ok || !ve.ok) throw new Error(`Datos inválidos en ${p.given}: ${JSON.stringify(!v.ok ? v.errors : !ve.ok ? ve.errors : "")}`);
      console.log(`+ ${p.sex === "M" ? "padre" : "madre"}: ${p.given} ${p.pat}${p.mat ? " " + p.mat : ""} (+ hecho del bautizo ${p.hecho.date})`);
      c.personas++; c.hechos++;
      if (!APPLY) continue;
      const r = await addRelative(treeId, { relation: "parent", of: hijoId, person }, actor);
      if (!r.ok) throw new Error(`${p.given}: ${r.error} ${JSON.stringify(r.errors ?? {})}`);
      const e = await createEvent(treeId, r.id, evForm(p), actor);
      if (!e.ok) throw new Error(`${p.given} (hecho): ${e.error} ${JSON.stringify(e.errors ?? {})}`);
    }
  }

  console.log(`\n${APPLY ? "Listo" : "Haría"}: ${c.personas} personas nuevas, ${c.hechos} hechos nuevos, ${c.saltados} saltados.`);
  if (!APPLY) console.log("Si está bien, corre de nuevo con: npm run db:cargar-zamora-6 -- --apply");
  await pool.end();
}
main().catch((e) => { console.error("ERROR:", e?.message || e); process.exit(1); });
