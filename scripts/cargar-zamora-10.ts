/**
 * Décima carga: datos de otra página, genealog.cl (familia Galdames, https://genealog.cl/Chile/G/Galdames/),
 * sobre la línea Galdames de Putaendo y Lontué. Sirve para contrastar lo que cargamos desde el Árbol Familiar de FamilySearch.
 *  - Confirma: Roque Galdames González casó con Agustina de Silva y Salamanca el 2 nov 1664 en Putaendo; ella era hija de Cristóbal de Silva Serrano y Francisca de la Guardia; Pedro Pablo Galdames (Pedro Galdames Silva) y su matrimonio con Francisca Ibaceta.
 *  - Corrige: Diego Galdames sería hijo NATURAL de Francisco Galdames de la Vega; la página no le da el apellido "López Zenteno", y Elvira López Zenteno sería esposa de Francisco, no madre de Diego.
 *  - Agrega: padrinos de 1664, bautizo de Pedro Pablo (1668), su matrimonio (1692), su testamento (1715), compra de Quinco (1659).
 * No crea personas nuevas: solo hechos (con el enlace a la página) en personas que ya están. Se puede correr más de una vez.
 * OJO: no sé qué fuentes originales cita la página; por eso cada hecho lo dice y pide confirmar con el acta.
 *
 *   npm run db:cargar-zamora-10            (solo muestra qué haría)
 *   npm run db:cargar-zamora-10 -- --apply (escribe)
 *   Opcional: --correo tu@correo.cl
 */
import dotenv from "dotenv";
import { getPool } from "../src/lib/db/pool";
import { createEvent } from "../src/lib/data/edit";
import { validateEvent } from "../src/lib/edit";

dotenv.config({ path: ".env.local", quiet: true });
dotenv.config({ quiet: true });

const APPLY = process.argv.includes("--apply");
const mailIdx = process.argv.indexOf("--correo");
const MAIL = mailIdx > 0 ? process.argv[mailIdx + 1] : null;
const URL = "https://genealog.cl/Chile/G/Galdames/";
const TITULO = "genealog.cl, familia Galdames (página de genealogía chilena; no cita acta en el resumen consultado)";
const AVISO = " Dato de genealog.cl: falta confirmar con el acta original.";
const PUT = "Putaendo, Aconcagua, Chile";
const LONT = "Lontué, Molina, Curicó, Chile";

type Hecho = {
  nombres: string[]; etiqueta: string; type: "EVEN" | "BAPM"; subtype: string; date: string; place: string; text: string;
  participants?: { role: string; name: string; personId: null }[];
};

const HECHOS: Hecho[] = [
  { nombres: ["Roque Galdames González"], etiqueta: "Roque Galdames González", type: "EVEN", subtype: "Matrimonio y familia (según genealog.cl)",
    date: "2 de noviembre de 1664", place: PUT,
    text: "Según genealog.cl: nació en el Maule hacia 1634 y murió entre 1680 y 1690. Se instaló en el valle de Putaendo y fue capitán. Casó con Agustina de Silva y Salamanca en la Parroquia San Antonio de Putaendo el 2 de noviembre de 1664 (coincide con el Árbol de FamilySearch). Hijos: Pedro, Gaspar, Antonia, Agustina y María." + AVISO,
    participants: [{ role: "Padrino", name: "Gregorio de Silva", personId: null }, { role: "Madrina", name: "Ana de Salamanca", personId: null }] },
  { nombres: ["Ana Agustina de Sylva y Salamanca"], etiqueta: "Ana Agustina de Sylva y Salamanca", type: "EVEN", subtype: "Padres confirmados (según genealog.cl)",
    date: "2 de noviembre de 1664", place: PUT,
    text: "genealog.cl la llama Agustina de Silva y Salamanca, esposa de Roque Galdames, e hija de Cristóbal de Silva Serrano y Francisca de la Guardia: coincide con el Árbol de FamilySearch, así que dos páginas distintas dan los mismos padres." + AVISO },
  { nombres: ["Pedro Pablo Galdames de Silva"], etiqueta: "Pedro Pablo Galdames de Silva", type: "BAPM", subtype: "",
    date: "7 de julio de 1668", place: PUT,
    text: "Según genealog.cl (donde figura como Pedro Galdames Silva, \"Pedro Pablo\"): bautizado en Putaendo el 7 de julio de 1668. El Árbol de FamilySearch lo da nacido en 1667; ambas fechas son compatibles." + AVISO },
  { nombres: ["Pedro Pablo Galdames de Silva"], etiqueta: "Pedro Pablo Galdames de Silva (matrimonio)", type: "EVEN", subtype: "Matrimonio con Francisca Ibaceta (según genealog.cl)",
    date: "mayo de 1692", place: "Curimón, Aconcagua, Chile",
    text: "Según genealog.cl: casó con Francisca Ibaceta en Curimón en mayo de 1692. Era capitán y agricultor del valle de Putaendo." + AVISO },
  { nombres: ["Pedro Pablo Galdames de Silva"], etiqueta: "Pedro Pablo Galdames de Silva (testamento)", type: "EVEN", subtype: "Testamento (según genealog.cl)",
    date: "14 de mayo de 1715", place: PUT,
    text: "Según genealog.cl: hizo su testamento en el valle de San Antonio de Putaendo el 14 de mayo de 1715 (el Árbol de FamilySearch da su muerte en 1715). El testamento podría estar en archivos notariales." + AVISO },
  { nombres: ["Diego Galdames López Zenteno"], etiqueta: "Diego Galdames", type: "EVEN", subtype: "DUDA: origen y apellido (según genealog.cl)",
    date: "c. 1598", place: "La Imperial, Chile",
    text: "genealog.cl lo da nacido en La Imperial hacia 1598 (Carahue es el sitio de La Imperial) e hijo NATURAL de Francisco Galdames de la Vega, y no le da el apellido \"López Zenteno\": en esa página Hernán López Zenteno aparece solo como hijo de Elvira Centeno, esposa de Francisco. El Árbol de FamilySearch lo hace hijo de Francisco y de Elvira López Zenteno: eso parece incorrecto, o Elvira no fue su madre. Falta resolver." + AVISO },
  { nombres: ["Diego Galdames López Zenteno"], etiqueta: "Diego Galdames (compra de Quinco)", type: "EVEN", subtype: "Compra de tierras en Quinco (según genealog.cl)",
    date: "12 de abril de 1659", place: LONT,
    text: "Según genealog.cl: se instaló en Lontué, donde tuvo tierras; posiblemente tuvo la estancia Panihue (Maule) en 1620. El 12 de abril de 1659 compró 400 cuadras en Quinco a Lucas Naranjo y Catalina del Pulgar. Casó con Lorenza González de Medina hacia 1620. Hijos: Antonia, Juan y Roque Galdames González. Su hijo Juan Galdames González, capitán, nació en Lontué y murió el 10 de enero de 1704." + AVISO },
  { nombres: ["Elvira López Zenteno Álvarez"], etiqueta: "Elvira López Zenteno Álvarez", type: "EVEN", subtype: "DUDA: ¿es la madre de Diego Galdames? (según genealog.cl)",
    date: "", place: "Valdivia, Los Lagos, Chile",
    text: "genealog.cl la nombra Elvira Centeno, esposa de Francisco Galdames de la Vega, y madre de Hernán López Zenteno. NO la da como madre de Diego Galdames, a quien llama hijo natural de Francisco. Probablemente es esposa de Francisco pero no madre de Diego: el vínculo que cargamos desde el Árbol de FamilySearch está en duda." + AVISO },
  { nombres: ["Lorenza González de Medina"], etiqueta: "Lorenza González de Medina", type: "EVEN", subtype: "Otro nombre (según genealog.cl)",
    date: "c. 1620", place: LONT,
    text: "genealog.cl la llama Lorenza González de Medina, también escrita Lorenza de la Cerda, esposa de Diego Galdames, con casamiento hacia 1620." + AVISO },
];

const pool = getPool();
let treeId = "";
let actor = { id: "", name: "" };
const c = { hechos: 0, saltados: 0 };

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

const evForm = (h: Hecho) => ({
  type: h.type, subtype: h.subtype, date: h.date, place: h.place, text: h.text,
  sourceUrl: URL, sourceTitle: TITULO, sourceQuote: "", participants: h.participants ?? [],
});

async function yaTiene(personId: string, h: Hecho): Promise<boolean> {
  const { rows } = await pool.query(
    `select 1 from citations ci join sources s on s.id = ci.source_id join events ev on ev.id = ci.event_id
     where ev.person_id = $1 and s.url = $2 and ev.event_type = $3 and coalesce(ev.event_subtype,'') = $4
       and coalesce(ev.date_text,'') = $5 limit 1`,
    [personId, URL, h.type, h.subtype, h.date]);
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

  for (const h of HECHOS) {
    const id = await buscar(...h.nombres);
    if (!id) { console.log(`! No encontré a ${h.etiqueta}: se salta.`); continue; }
    const form = evForm(h);
    const ve = validateEvent(form);
    if (!ve.ok) throw new Error(`Hecho inválido de ${h.etiqueta}: ${JSON.stringify(ve.errors)}`);
    if (await yaTiene(id, h)) { console.log(`= ${h.etiqueta}: ${h.subtype || h.type} ya cargado`); c.saltados++; continue; }
    console.log(`+ ${h.etiqueta}: ${h.subtype || h.type} ${h.date}`);
    c.hechos++;
    if (!APPLY) continue;
    const e = await createEvent(treeId, id, form, actor);
    if (!e.ok) throw new Error(`${h.etiqueta} (hecho): ${e.error} ${JSON.stringify(e.errors ?? {})}`);
  }

  console.log(`\n${APPLY ? "Listo" : "Haría"}: ${c.hechos} hechos nuevos, ${c.saltados} saltados.`);
  if (!APPLY) console.log("Si está bien, corre de nuevo con: npm run db:cargar-zamora-10 -- --apply");
  await pool.end();
}
main().catch((e) => { console.error("ERROR:", e?.message || e); process.exit(1); });
