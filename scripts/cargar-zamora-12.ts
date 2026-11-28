/**
 * Duodécima carga: cargos militares y correcciones/dudas de la línea Galdames (investigación del 8-9 nov 2026).
 * No crea personas ni borra nada: agrega hechos con su fuente y notas de DUDA donde las fuentes se contradicen.
 *  - Francisco Galdames de la Vega: capitán y consejero de guerra (Barros Arana, Historia general de Chile; acta de la junta de guerra en el Archivo de Indias). Fuente descrita en el texto: falta el tomo y el año.
 *  - Roque, Pedro Pablo Galdames y Cristóbal de Sylva: cargo militar según genealog.cl / FamilySearch / un árbol de Geneanet (todos de segunda mano, sin acta): falta confirmarlo.
 *  - Lugar del matrimonio de Roque (1664): Santa Rosa de Los Andes según el índice de FamilySearch (no Putaendo).
 *  - Dudas: muerte de Roque (1685), fechas de Pedro Pablo (bautizo 1667/1668, matrimonio 1692, muerte/testamento 1715), nacimiento de Lorenza González (1614 vs c. 1605), madre de Diego Galdames.
 * Se puede correr más de una vez: salta lo que ya está.
 *
 *   npm run db:cargar-zamora-12            (solo muestra qué haría)
 *   npm run db:cargar-zamora-12 -- --apply (escribe)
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
const REG = (id: string) => `https://www.familysearch.org/ark:/61903/1:1:${id}`;
const GEN = "https://genealog.cl/Chile/G/Galdames/";
const T_FICHA = "Árbol Familiar de FamilySearch (colaborativo; no es un acta original)";
const T_GEN = "genealog.cl, familia Galdames (página de genealogía chilena; no cita acta en el resumen consultado)";
const T_REG = "Chile, matrimonios, 1579-1930 (FamilySearch, índice)";
const PUT = "Putaendo, Aconcagua, Chile";
const SRLA = "Santa Rosa de Los Andes, Los Andes, Aconcagua, Chile";
const AVISO = " Falta confirmarlo con el acta original.";
const GEO = "Un árbol de Geneanet (rodrigojuanb, que cita Geni y el sitio Soto-Silva; sin actas)";

type Hecho = {
  nombres: string[]; etiqueta: string; type: "EVEN" | "OCCU"; subtype: string; date: string; place: string; text: string;
  url: string; title: string;
};

const HECHOS: Hecho[] = [
  { nombres: ["Francisco Galdames de la Vega"], etiqueta: "Francisco Galdames de la Vega", type: "OCCU", subtype: "",
    date: "", place: "Chile",
    text: "Capitán. Aparece como \"el capitán Francisco Galdames de la Vega\", nombrado por el Virrey consejero en asuntos de guerra, junto al Gobernador, el padre visitador y los maestres de campo Álvaro Núñez de Pineda y Alonso Cid Maldonado, en una junta de guerra cuya acta se conserva en el Archivo de Indias. Fuente: Diego Barros Arana, Historia general de Chile (pasaje que leyó Cas; falta anotar el tomo, la página y el año de la junta; por el padre visitador sería hacia 1612). Es el único cargo militar de la familia respaldado por un documento citado en un libro." + AVISO,
    url: "", title: "" },
  { nombres: ["Roque Galdames González"], etiqueta: "Roque Galdames González", type: "OCCU", subtype: "",
    date: "", place: PUT,
    text: "Capitán (del Real Ejército, según algunas fichas). Lo dicen genealog.cl, el Árbol Familiar de FamilySearch y un árbol de Geneanet; ninguno cita un acta, y las tres parecen venir de la misma tradición familiar. En el Chile colonial \"capitán\" era a menudo un grado de milicias de vecinos y no de ejército de carrera. Pendiente: ver si el acta de 1664 o los bautizos de sus hijos dicen \"Capitán\" antes de su nombre." + AVISO,
    url: GEN, title: T_GEN },
  { nombres: ["Roque Galdames González"], etiqueta: "Roque Galdames González (lugar del matrimonio)", type: "EVEN", subtype: "Lugar del matrimonio de 1664 (índice de FamilySearch)",
    date: "2 de noviembre de 1664", place: SRLA,
    text: "El registro indexado del matrimonio de Roque de Galdames con Agustina de Silva dice Santa Rosa de Los Andes (lugar original) y no trae ningún título. genealog.cl lo ubica en la Parroquia San Antonio de Putaendo: las dos páginas no coinciden. Un árbol de Geneanet también dice Santa Rosa de Los Andes. Hay que ver la imagen del libro.",
    url: REG("FV94-Q2S"), title: T_REG },
  { nombres: ["Roque Galdames González"], etiqueta: "Roque Galdames González (hijo Juan)", type: "EVEN", subtype: "Matrimonio de su hijo Juan Galdames (índice de FamilySearch)",
    date: "1692", place: "Los Andes, Aconcagua, Chile",
    text: "El índice tiene el matrimonio de Juan Galdames (hijo de Roque Galdames y Agustina) con Isabel, hacia el 23 de mayo de 1692 en Los Andes, que sería hermano de Pedro Pablo. Un árbol de Geneanet da el matrimonio de Pedro Pablo el 25 de mayo de 1692 en Santa Rosa de Los Andes: dos hermanos casados con dos días de diferencia en la misma parroquia es raro; puede haber confusión entre ambos actos. Mirar la imagen.",
    url: REG("FJ1D-CFQ"), title: T_REG },
  { nombres: ["Roque Galdames González"], etiqueta: "Roque Galdames González (muerte)", type: "EVEN", subtype: "DUDA: fecha de muerte",
    date: "1680-1690", place: PUT,
    text: "FamilySearch da su muerte en 1685, pero la fuente de ese año en su ficha parece ser el bautizo de un hijo (un registro con padres Galdames y Agustina, 1685), no una defunción: 1685 sería el último año en que aparece vivo. genealog.cl dice que murió entre 1680 y 1690; un árbol de Geneanet dice 1685 en Putaendo, a los 51 años. Por eso la muerte \"c. 1685\" cargada antes es solo una estimación." + AVISO,
    url: FICHA("MWK6-69T"), title: T_FICHA },
  { nombres: ["Pedro Pablo Galdames de Silva"], etiqueta: "Pedro Pablo Galdames de Silva (cargo)", type: "OCCU", subtype: "",
    date: "", place: PUT,
    text: "Capitán y agricultor del valle de Putaendo (genealog.cl; un árbol de Geneanet agrega \"del Real Ejército\"). Ninguna de las dos páginas cita un acta." + AVISO,
    url: GEN, title: T_GEN },
  { nombres: ["Pedro Pablo Galdames de Silva"], etiqueta: "Pedro Pablo Galdames de Silva (dudas)", type: "EVEN", subtype: "DUDA: fechas y lugares",
    date: "1667-1715", place: PUT,
    text: `Las fuentes no coinciden. Nacimiento: ${GEO} dice el 5 de julio de 1667 en San Felipe; genealog.cl dice bautizado el 7 de julio de 1668 en Putaendo; en la ficha de Roque en FamilySearch hay bautizos de un Pedro Pablo en 1667 y en 1668 (podrían ser dos hijos con el mismo nombre, el primero muerto de niño; hipótesis). Matrimonio con Francisca Ibaceta: genealog.cl dice mayo de 1692 en Curimón; Geneanet dice el 25 de mayo de 1692 en Santa Rosa de Los Andes. Muerte: Geneanet dice el 14 de mayo de 1715 en Putaendo; genealog.cl dice que esa es la fecha de su testamento, así que probablemente no es la muerte.` + AVISO,
    url: GEN, title: T_GEN },
  { nombres: ["Cristóbal de Sylva Serrano"], etiqueta: "Cristóbal de Sylva Serrano", type: "OCCU", subtype: "",
    date: "", place: PUT,
    text: "Teniente del Real Ejército y capitán, según su ficha de FamilySearch (el dato de teniente tiene 0 fuentes; el de capitán, 1) y un árbol de Geneanet que lo llama teniente. Falta confirmarlo con un documento." + AVISO,
    url: FICHA("GV3S-Y3F"), title: T_FICHA },
  { nombres: ["Lorenza González de Medina"], etiqueta: "Lorenza González de Medina", type: "EVEN", subtype: "DUDA: año de nacimiento",
    date: "c. 1605", place: "Maule, Chile",
    text: "El árbol de FamilySearch la da nacida hacia 1605 y un árbol de Geneanet en 1614. Si se casó con Diego Galdames en 1620, haber nacido en 1614 es imposible (tendría 6 años): c. 1605 es más creíble." + AVISO,
    url: FICHA("L6LT-3RC"), title: T_FICHA },
  { nombres: ["Diego Galdames López Zenteno"], etiqueta: "Diego Galdames (madre)", type: "EVEN", subtype: "DUDA: ¿hijo de Elvira López Zenteno?",
    date: "c. 1598", place: "Carahue, Cautín, Chile",
    text: "Varios árboles (FamilySearch y uno de Geneanet) lo hacen hijo de Francisco Galdames de la Vega y Elvira López Zenteno. Pero genealog.cl lo llama hijo natural de Francisco, y su página de la familia Zenteno dice que Elvira no tuvo hijos con Francisco y se casó después con Antonio Recio de Soto (esa página tiene una incoherencia de fechas). Los árboles que lo dan como hijo de Elvira parecen copiarse entre sí. Pendiente de resolver." + AVISO,
    url: GEN, title: T_GEN },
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
  sourceUrl: h.url, sourceTitle: h.title, sourceQuote: "", participants: [],
});

async function yaTiene(personId: string, h: Hecho): Promise<boolean> {
  const { rows } = await pool.query(
    `select 1 from events ev
      where ev.person_id = $1 and ev.event_type = $2 and coalesce(ev.event_subtype,'') = $3
        and coalesce(ev.date_text,'') = $4
        and (left(coalesce(ev.description,''), 60) = left($5, 60)) limit 1`,
    [personId, h.type, h.subtype, h.date, h.text]);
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
    console.log(`+ ${h.etiqueta}: ${h.subtype || h.type} ${h.date}${h.url ? "" : "  (fuente descrita en el texto, sin enlace)"}`);
    c.hechos++;
    if (!APPLY) continue;
    const e = await createEvent(treeId, id, form, actor);
    if (!e.ok) throw new Error(`${h.etiqueta} (hecho): ${e.error} ${JSON.stringify(e.errors ?? {})}`);
  }

  console.log(`\n${APPLY ? "Listo" : "Haría"}: ${c.hechos} hechos nuevos, ${c.saltados} saltados.`);
  if (!APPLY) console.log("Si está bien, corre de nuevo con: npm run db:cargar-zamora-12 -- --apply");
  await pool.end();
}
main().catch((e) => { console.error("ERROR:", e?.message || e); process.exit(1); });
