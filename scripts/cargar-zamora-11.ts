/**
 * Undécima carga: nacimientos y muertes (estimados o exactos) de las personas que cargamos desde el Árbol Familiar
 * de FamilySearch (cargar-zamora-6 al 9), cada uno con el enlace a la ficha y el lugar cuando lo trae.
 * Las fechas con "c." son estimadas (la ficha dice "hacia"/"aproximadamente" o solo se conoce por el bautizo).
 * Bartola Galdames ya tenía nacimiento y muerte: solo se agrega su bautizo.
 * No crea personas. Se puede correr más de una vez: salta lo que la persona ya tiene.
 *
 *   npm run db:cargar-zamora-11            (solo muestra qué haría)
 *   npm run db:cargar-zamora-11 -- --apply (escribe)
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
const FICHA = (id: string) => `https://www.familysearch.org/es/tree/person/details/${id}`;
const TITULO = "Árbol Familiar de FamilySearch (colaborativo; no es un acta original)";
const AVISO = " Dato del Árbol Familiar de FamilySearch, no de un acta propia: falta confirmar con el registro original.";
const ROTULO: Record<string, string> = { BIRT: "Nacimiento", BAPM: "Bautizo", DEAT: "Muerte", BURI: "Sepultura" };

type Dato = { nombre: string; type: "BIRT" | "BAPM" | "DEAT" | "BURI"; date: string; place: string; ficha: string; fuentes: string; extra: string };

const DATOS: Dato[] = [
  { nombre: "Manuel Mendiola Morales", type: "BIRT", date: "c. 1790", place: "Aconcagua, Chile", ficha: "L5F6-97B", fuentes: "1 fuente en el nacimiento", extra: "" },
  { nombre: "Tadea Herrera", type: "BIRT", date: "", place: "Aconcagua, Chile", ficha: "MVGP-VB9", fuentes: "2 fuentes en el nacimiento; sin fecha", extra: "" },
  { nombre: "Norberto Lobo", type: "BIRT", date: "c. 1730", place: "Chile", ficha: "G3QL-6YK", fuentes: "5 fuentes en el nacimiento; sin lugar preciso", extra: "" },
  { nombre: "Isabel Muñoz", type: "BIRT", date: "c. 1738", place: "San Felipe de Aconcagua, Chile", ficha: "LH14-ZMM", fuentes: "5 fuentes", extra: "Fecha estimada desde el bautizo (14 de agosto de 1738)." },
  { nombre: "Isabel Muñoz", type: "BAPM", date: "14 de agosto de 1738", place: "San Felipe de Aconcagua, Chile", ficha: "LH14-ZMM", fuentes: "5 fuentes", extra: "" },
  { nombre: "Francisco Ahumada", type: "BIRT", date: "c. 1733", place: "San Felipe de Aconcagua, Chile", ficha: "LBP2-CV2", fuentes: "2 fuentes en el nacimiento", extra: "Fecha estimada desde el bautizo (17 de febrero de 1733)." },
  { nombre: "Francisco Ahumada", type: "BAPM", date: "17 de febrero de 1733", place: "San Felipe de Aconcagua, Chile", ficha: "LBP2-CV2", fuentes: "3 fuentes", extra: "" },
  { nombre: "Narcisa Herrera", type: "BIRT", date: "c. 1749", place: "San Felipe, Aconcagua, Chile", ficha: "LH14-YCN", fuentes: "34 fuentes", extra: "Fecha estimada desde el bautizo (12 de febrero de 1749)." },
  { nombre: "Narcisa Herrera", type: "BAPM", date: "12 de febrero de 1749", place: "San Felipe, Aconcagua, Chile", ficha: "LH14-YCN", fuentes: "34 fuentes", extra: "" },
  { nombre: "Fernando Mendiola", type: "BIRT", date: "c. 1752", place: "Chile", ficha: "GSX1-NCL", fuentes: "1 fuente", extra: "" },
  { nombre: "Alfonsa Rosa Morales", type: "BIRT", date: "c. 1754", place: "Chile", ficha: "GSXB-YLV", fuentes: "2 fuentes", extra: "" },
  { nombre: "Alfonsa Rosa Morales", type: "BURI", date: "22 de marzo de 1780", place: "San Felipe, Valparaíso, Chile", ficha: "GSXB-YLV", fuentes: "1 fuente", extra: "Sepultura; la muerte fue poco antes." },
  { nombre: "Ascencio Muñoz Lazo", type: "BIRT", date: "c. 1700", place: "Santa Rosa, Los Andes, Aconcagua, Chile", ficha: "LH14-3ZP", fuentes: "23 fuentes", extra: "Fecha estimada desde el bautizo (24 de febrero de 1700)." },
  { nombre: "Ascencio Muñoz Lazo", type: "BAPM", date: "24 de febrero de 1700", place: "Santa Rosa, Los Andes, Aconcagua, Chile", ficha: "LH14-3ZP", fuentes: "23 fuentes", extra: "" },
  { nombre: "Ascencio Muñoz Lazo", type: "DEAT", date: "", place: "San Felipe, Aconcagua, Chile", ficha: "LH14-3ZP", fuentes: "23 fuentes en la defunción; sin fecha", extra: "Falta la fecha de muerte (su viuda Bartola testó en 1748, así que murió hacia 1747-1748)." },
  { nombre: "Bartola Galdames Ibaceta", type: "BAPM", date: "14 de enero de 1704", place: "Santa Rosa, Los Andes, Aconcagua, Chile", ficha: "96YZ-J97", fuentes: "26 fuentes", extra: "" },
  { nombre: "Laureano Ahumada", type: "BIRT", date: "c. 1705", place: "", ficha: "LYKR-VQ7", fuentes: "0 fuentes", extra: "" },
  { nombre: "Juana Ortega", type: "BIRT", date: "c. 1708", place: "", ficha: "LYKR-VQ8", fuentes: "sin lugar", extra: "" },
  { nombre: "Agustín Muñoz López", type: "BIRT", date: "c. 1675", place: "", ficha: "9JT4-T7H", fuentes: "sin lugar", extra: "" },
  { nombre: "Isabel Lazo Roco", type: "BIRT", date: "c. 1677", place: "", ficha: "9JT4-RHD", fuentes: "sin lugar", extra: "" },
  { nombre: "Francisca Ibaceta Arroyo", type: "BIRT", date: "c. 1679", place: "", ficha: "GHYG-VL7", fuentes: "sin lugar", extra: "" },
  { nombre: "Margarita Herrera", type: "BIRT", date: "c. 1729", place: "", ficha: "MZSR-191", fuentes: "sin lugar", extra: "" },
  { nombre: "Francisco Ibaceta", type: "BIRT", date: "c. 1646", place: "Santa Rosa, Los Andes, Aconcagua, Chile", ficha: "96YZ-SPF", fuentes: "8 fuentes", extra: "" },
  { nombre: "Juana de Arroyo", type: "BIRT", date: "c. 1650", place: "Santa Rosa, Los Andes, Aconcagua, Chile", ficha: "96YZ-SP1", fuentes: "7 fuentes", extra: "" },
  { nombre: "Pedro Pablo Galdames de Silva", type: "BIRT", date: "c. 1667", place: "Putaendo, Aconcagua, Chile", ficha: "9JT4-9QD", fuentes: "", extra: "Fecha de FamilySearch (1667); genealog.cl da el bautizo el 7 de julio de 1668. Lugar: según genealog.cl era natural del valle de Putaendo." },
  { nombre: "Pedro Pablo Galdames de Silva", type: "DEAT", date: "1715", place: "Putaendo, Aconcagua, Chile", ficha: "9JT4-9QD", fuentes: "", extra: "Año de FamilySearch; genealog.cl da su testamento en Putaendo el 14 de mayo de 1715." },
  { nombre: "Roque Galdames González", type: "BIRT", date: "c. 1634", place: "Maule, Chile", ficha: "MWK6-69T", fuentes: "23 fuentes", extra: "" },
  { nombre: "Roque Galdames González", type: "DEAT", date: "c. 1685", place: "Putaendo, Aconcagua, Chile", ficha: "MWK6-69T", fuentes: "23 fuentes", extra: "FamilySearch da 1685; genealog.cl dice que murió entre 1680 y 1690." },
  { nombre: "Ana Agustina de Sylva y Salamanca", type: "BIRT", date: "1646", place: "Putaendo, Aconcagua, Chile", ficha: "MWK6-63L", fuentes: "20 fuentes", extra: "" },
  { nombre: "Ana Agustina de Sylva y Salamanca", type: "DEAT", date: "1690", place: "Santiago, Chile", ficha: "MWK6-63L", fuentes: "20 fuentes", extra: "" },
  { nombre: "Diego Galdames López Zenteno", type: "BIRT", date: "c. 1598", place: "Carahue, Cautín, Chile", ficha: "GS13-KFQ", fuentes: "0 fuentes", extra: "genealog.cl lo da nacido en La Imperial (hoy Carahue) y como hijo natural de Francisco Galdames de la Vega." },
  { nombre: "Diego Galdames López Zenteno", type: "DEAT", date: "1650", place: "", ficha: "GS13-KFQ", fuentes: "0 fuentes", extra: "" },
  { nombre: "Lorenza González de Medina", type: "BIRT", date: "c. 1605", place: "Maule, Chile", ficha: "L6LT-3RC", fuentes: "1 fuente", extra: "" },
  { nombre: "Lorenza González de Medina", type: "DEAT", date: "1650", place: "Maule, Chile", ficha: "L6LT-3RC", fuentes: "0 fuentes en la muerte", extra: "" },
  { nombre: "Cristóbal de Sylva Serrano", type: "BIRT", date: "1619", place: "Santiago, Chile", ficha: "GV3S-Y3F", fuentes: "0 fuentes en el nacimiento", extra: "" },
  { nombre: "Cristóbal de Sylva Serrano", type: "DEAT", date: "19 de diciembre de 1689", place: "Putaendo, Aconcagua, Chile", ficha: "GV3S-Y3F", fuentes: "0 fuentes en la muerte", extra: "" },
  { nombre: "Francisca Ábila de la Guardia Durán de Salamanca", type: "BIRT", date: "1624", place: "Santiago, Chile", ficha: "LR15-53Z", fuentes: "0 fuentes en el nacimiento", extra: "" },
  { nombre: "Francisca Ábila de la Guardia Durán de Salamanca", type: "DEAT", date: "11 de julio de 1690", place: "Putaendo, Aconcagua, Chile", ficha: "LR15-53Z", fuentes: "0 fuentes en la muerte", extra: "" },
  { nombre: "Francisco Galdames de la Vega", type: "BIRT", date: "1561", place: "Carahue, Cautín, Chile", ficha: "KZCM-J7M", fuentes: "1 fuente", extra: "" },
  { nombre: "Francisco Galdames de la Vega", type: "DEAT", date: "1612", place: "Concepción, Biobío, Chile", ficha: "KZCM-J7M", fuentes: "1 fuente", extra: "" },
  { nombre: "Elvira López Zenteno Álvarez", type: "BIRT", date: "1570", place: "Lontué, Maule, Chile", ficha: "LBY8-1PT", fuentes: "1 fuente", extra: "Su vínculo como madre de Diego Galdames está en duda (ver nota)." },
  { nombre: "Elvira López Zenteno Álvarez", type: "DEAT", date: "c. 1612", place: "Perquilauquén, Ñuble, Biobío, Chile", ficha: "LBY8-1PT", fuentes: "1 fuente", extra: "" },
  { nombre: "Pedro de Sylva Rodríguez", type: "BIRT", date: "5 de septiembre de 1583", place: "El Sagrario, Santiago, Chile", ficha: "GKJZ-G7J", fuentes: "0 fuentes", extra: "" },
  { nombre: "Pedro de Sylva Rodríguez", type: "DEAT", date: "1662", place: "", ficha: "GKJZ-G7J", fuentes: "0 fuentes", extra: "" },
  { nombre: "Beatriz Serrano Carrasco", type: "BIRT", date: "1587", place: "Cartagena, Región de Murcia, España", ficha: "GKZZ-87G", fuentes: "0 fuentes", extra: "" },
  { nombre: "Beatriz Serrano Carrasco", type: "DEAT", date: "2 de marzo de 1662", place: "Santiago, Chile", ficha: "GKZZ-87G", fuentes: "0 fuentes", extra: "" },
  { nombre: "Juan de la Guardia Berberana", type: "BIRT", date: "c. 1589", place: "Castro, Chiloé, Chile", ficha: "G7BG-QKH", fuentes: "0 fuentes", extra: "" },
  { nombre: "Juan de la Guardia Berberana", type: "DEAT", date: "20 de agosto de 1667", place: "San Juan, Argentina", ficha: "G7BG-QKH", fuentes: "0 fuentes", extra: "" },
];

const pool = getPool();
let treeId = "";
let actor = { id: "", name: "" };
const c = { hechos: 0, saltados: 0 };

async function buscar(n: string): Promise<string | null> {
  const { rows } = await pool.query(
    `select p.id from persons p join person_names pn on pn.person_id = p.id
     where p.tree_id = $1 and lower(pn.display_name) = lower($2) group by p.id`, [treeId, n]);
  if (rows.length > 1) throw new Error(`Hay ${rows.length} personas llamadas "${n}". Revisa el árbol.`);
  return rows.length === 1 ? (rows[0].id as string) : null;
}

const texto = (d: Dato) =>
  `${ROTULO[d.type]} ${d.date.startsWith("c.") ? "estimado" : "según la ficha"}: ${d.date || "sin fecha"}${d.place ? ", " + d.place : ""}. ` +
  `Según el árbol de FamilySearch (${d.ficha}${d.fuentes ? "; " + d.fuentes : ""}).${d.extra ? " " + d.extra : ""}` + AVISO;

const evForm = (d: Dato) => ({
  type: d.type, subtype: "", date: d.date, place: d.place, text: texto(d),
  sourceUrl: FICHA(d.ficha), sourceTitle: TITULO, sourceQuote: "", participants: [],
});

async function yaTiene(personId: string, d: Dato): Promise<boolean> {
  const { rows } = await pool.query(
    `select 1 from events where person_id = $1 and event_type = $2 limit 1`, [personId, d.type]);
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

  for (const d of DATOS) {
    const id = await buscar(d.nombre);
    if (!id) { console.log(`! No encontré a ${d.nombre}: se salta.`); continue; }
    const form = evForm(d);
    const ve = validateEvent(form);
    if (!ve.ok) throw new Error(`Hecho inválido de ${d.nombre} (${d.type}): ${JSON.stringify(ve.errors)}`);
    if (await yaTiene(id, d)) { console.log(`= ${d.nombre}: ya tiene ${ROTULO[d.type].toLowerCase()}`); c.saltados++; continue; }
    console.log(`+ ${d.nombre}: ${ROTULO[d.type]} ${d.date || "(sin fecha)"}${d.place ? " · " + d.place : ""}`);
    c.hechos++;
    if (!APPLY) continue;
    const e = await createEvent(treeId, id, form, actor);
    if (!e.ok) throw new Error(`${d.nombre} (${d.type}): ${e.error} ${JSON.stringify(e.errors ?? {})}`);
  }

  console.log(`\n${APPLY ? "Listo" : "Haría"}: ${c.hechos} hechos nuevos, ${c.saltados} saltados.`);
  if (!APPLY) console.log("Si está bien, corre de nuevo con: npm run db:cargar-zamora-11 -- --apply");
  await pool.end();
}
main().catch((e) => { console.error("ERROR:", e?.message || e); process.exit(1); });
