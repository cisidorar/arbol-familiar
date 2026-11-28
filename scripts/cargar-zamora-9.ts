/**
 * Novena carga: la línea Galdames / Sylva / Ibaceta del siglo XVII (pedigrí de Bartola Galdames Ibaceta en el Árbol Familiar de FamilySearch, 8 nov 2026).
 * Hay que haber corrido antes cargar-zamora-8 con --apply. Cuatro generaciones sobre Pedro Pablo Galdames y Francisca Ibaceta.
 * Cada persona lleva un hecho con el enlace a su ficha, y cuatro matrimonios (hecho del marido).
 * Las generaciones más antiguas (Diego Galdames y arriba) tienen 0 o 1 fuente en FamilySearch: cada nota lo dice. Todo con el enlace a la ficha. El Árbol Familiar es colaborativo, no un acta original: cada nota lo dice.
 * Se puede correr más de una vez: salta a quien ya tenga padres y los hechos ya cargados.
 *
 *   npm run db:cargar-zamora-9            (solo muestra qué haría)
 *   npm run db:cargar-zamora-9 -- --apply (escribe)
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


const AR = "Aconcagua, Chile";
const PUT = "Putaendo, " + AR;
const MAU = "Maule, Chile";
const LONT = "Lontué, Molina, Curicó, Chile";
const STGO = "Santiago, Chile";
const VALD = "Valdivia, Los Lagos, Chile";
const SR = "Santa Rosa, Los Andes, " + AR;

type Padre = { given: string; pat: string; mat: string; sex: "M" | "F"; nota: string; ficha: string; date: string; place: string; text: string };
type Hijo = { nombres: string[]; etiqueta: string; padres: Padre[] };
type Hecho = { nombres: string[]; etiqueta: string; subtype: string; date: string; place: string; text: string; ficha: string };

const sinActa = (fuentes: string) => `Según el árbol de FamilySearch${fuentes}.`;
const nt = (rol: string, de: string, ficha: string, extra = "") => `${rol} de ${de} según el árbol de FamilySearch (${ficha}).${extra}` + AVISO;

// Se procesan en orden: cada generación busca a su hijo/a entre quienes se crearon en la anterior.
const HIJOS: Hijo[] = [
  {
    nombres: ["Pedro Pablo Galdames de Silva", "Pedro Pablo Galdames Silva"], etiqueta: "Pedro Pablo Galdames de Silva",
    padres: [
      { given: "Roque", pat: "Galdames", mat: "González", sex: "M", ficha: "MWK6-69T", date: "c. 1634", place: MAU,
        text: sinActa(" (24 fuentes en la ficha) nació hacia 1634 en el Maule y murió en 1685 en Putaendo, donde residía. Capitán del Real Ejército. Casó con Ana Agustina de Sylva y Salamanca el 2 de noviembre de 1664 en Putaendo")
          + " Padre de Pedro Pablo Galdames de Silva (1667-1715).",
        nota: nt("Padre", "Pedro Pablo Galdames de Silva", "MWK6-69T", " Capitán del Real Ejército. Apellido Galdames: posible relación con Natividad Galdames, sin confirmar.") },
      { given: "Ana Agustina", pat: "de Sylva", mat: "y Salamanca", sex: "F", ficha: "MWK6-63L", date: "1646", place: PUT,
        text: sinActa(" (24 fuentes en la ficha) nació en 1646 en Putaendo y murió en 1690 en Santiago. También aparece como Agustina de Silva, Ana Agustina de Silba y Agustina Silva Salamanca")
          + " Casó con Roque Galdames González el 2 de noviembre de 1664 en Putaendo. Madre de Pedro Pablo Galdames de Silva.",
        nota: nt("Madre", "Pedro Pablo Galdames de Silva", "MWK6-63L", " Se escribe de varias formas: Sylva, Silva, Silba.") },
    ],
  },
  {
    nombres: ["Francisca Ibaceta Arroyo"], etiqueta: "Francisca Ibaceta Arroyo",
    padres: [
      { given: "Francisco", pat: "Ibaceta", mat: "", sex: "M", ficha: "96YZ-SPF", date: "c. 1646", place: SR,
        text: sinActa(" (8 fuentes en la ficha) nació hacia 1646 en Santa Rosa de los Andes. También aparece como Francisco de Ibaseta y Francisco de Ibasita")
          + " Casado con Juana de Arroyo. Padre de Francisca Ibaceta Arroyo (n. 1679). Sin padres en el árbol.",
        nota: nt("Padre", "Francisca Ibaceta Arroyo", "96YZ-SPF", " El apellido se escribe Ibaceta, Ibaseta o Ibasita.") },
      { given: "Juana", pat: "de Arroyo", mat: "", sex: "F", ficha: "96YZ-SP1", date: "c. 1650", place: SR,
        text: sinActa(" (7 fuentes en la ficha) nació hacia 1650 en Santa Rosa de los Andes. También aparece como Juana de Arroio")
          + " Casada con Francisco Ibaceta. Madre de Francisca Ibaceta Arroyo. Sin padres en el árbol.",
        nota: nt("Madre", "Francisca Ibaceta Arroyo", "96YZ-SP1") },
    ],
  },
  {
    nombres: ["Roque Galdames González"], etiqueta: "Roque Galdames González",
    padres: [
      { given: "Diego", pat: "Galdames", mat: "López Zenteno", sex: "M", ficha: "GS13-KFQ", date: "c. 1598", place: "Carahue, Cautín, Chile",
        text: "Según el árbol de FamilySearch (la ficha tiene 0 fuentes) nació hacia 1598 en Carahue y murió en 1650. Se llama \"Dn. Diego Galdames i López Zenteno\". Casó con Lorenza González i de Medina en 1620 en Lontué (Curicó); estancia Parihue, dueño de 400 cuadras en Quinco. Padre de Roque Galdames González.",
        nota: nt("Padre", "Roque Galdames González", "GS13-KFQ", " OJO: la ficha no tiene ninguna fuente; tratarlo solo como pista. Nombre original: Dn. Diego Galdames i López Zenteno.") },
      { given: "Lorenza", pat: "González", mat: "de Medina", sex: "F", ficha: "L6LT-3RC", date: "c. 1605", place: MAU,
        text: "Según el árbol de FamilySearch (la ficha tiene 1 fuente) nació hacia 1605 en el Maule y murió en 1650. Se llama \"Lorenza González i de Medina\". Casó con Diego Galdames i López Zenteno en 1620 en Lontué. Madre de Roque Galdames González.",
        nota: nt("Madre", "Roque Galdames González", "L6LT-3RC", " OJO: la ficha tiene una sola fuente; tratarlo como pista.") },
    ],
  },
  {
    nombres: ["Ana Agustina de Sylva y Salamanca", "Ana Agustina de Sylva Salamanca", "Ana Agustina Sylva Salamanca"], etiqueta: "Ana Agustina de Sylva y Salamanca",
    padres: [
      { given: "Cristóbal", pat: "de Sylva", mat: "Serrano", sex: "M", ficha: "GV3S-Y3F", date: "1619", place: STGO,
        text: sinActa(" (13 fuentes en la ficha, ninguna para el nacimiento) nació en 1619 en Santiago y murió el 19 de diciembre de 1689 en Putaendo. Teniente del Real Ejército y capitán. Se llama \"Dn. Cristóbal de Sylva i Serrano\"")
          + " Casado con Francisca Ábila de la Guardia Durán de Salamanca. Padre de Ana Agustina de Sylva y Salamanca.",
        nota: nt("Padre", "Ana Agustina de Sylva y Salamanca", "GV3S-Y3F", " Teniente del Real Ejército y capitán.") },
      { given: "Francisca", pat: "Ábila de la Guardia", mat: "Durán de Salamanca", sex: "F", ficha: "LR15-53Z", date: "1624", place: STGO,
        text: sinActa(" (17 fuentes en la ficha, ninguna para el nacimiento) nació en 1624 en Santiago y murió el 11 de julio de 1690 en Putaendo. También aparece como Francisca de Salamanca y Francisca de la Guardia. Se llama \"Dña. Francisca Ábila de la Guardia Durán de Salamanca\"")
          + " Casada con Cristóbal de Sylva i Serrano. Madre de Ana Agustina de Sylva y Salamanca.",
        nota: nt("Madre", "Ana Agustina de Sylva y Salamanca", "LR15-53Z") },
    ],
  },
  {
    nombres: ["Diego Galdames López Zenteno", "Diego Galdames"], etiqueta: "Diego Galdames López Zenteno",
    padres: [
      { given: "Francisco", pat: "Galdames", mat: "de la Vega", sex: "M", ficha: "KZCM-J7M", date: "1561", place: VALD,
        text: "Según el árbol de FamilySearch nació en 1561 y murió en 1612. Se llama \"Francisco Galdames i de la Vega\". Casó hacia 1586 en Valdivia con Elvira López Zenteno i Álvarez. Padre de Diego Galdames i López Zenteno.",
        nota: nt("Padre", "Diego Galdames López Zenteno", "KZCM-J7M", " Nacido en 1561: ficha de pocas fuentes; tratarlo como pista.") },
      { given: "Elvira", pat: "López Zenteno", mat: "Álvarez", sex: "F", ficha: "LBY8-1PT", date: "1570", place: VALD,
        text: "Según el árbol de FamilySearch nació en 1570 y murió en 1612. Se llama \"Dña. Elvira López Zenteno i Álvarez\". Casó hacia 1586 en Valdivia con Francisco Galdames i de la Vega. Madre de Diego Galdames i López Zenteno.",
        nota: nt("Madre", "Diego Galdames López Zenteno", "LBY8-1PT", " Tratarlo como pista.") },
    ],
  },
  {
    nombres: ["Lorenza González de Medina", "Lorenza González"], etiqueta: "Lorenza González de Medina",
    padres: [
      { given: "María", pat: "González", mat: "de Medina", sex: "F", ficha: "96YG-P24", date: "",  place: MAU,
        text: "Según el árbol de FamilySearch (96YG-P24) es la madre de Lorenza González i de Medina; se llama \"Dña. María González i de Medina\". Sin fechas ni padres en la ficha. El padre de Lorenza no está registrado.",
        nota: nt("Madre", "Lorenza González de Medina", "96YG-P24", " Sin fechas; tratarlo como pista. Padre desconocido.") },
    ],
  },
  {
    nombres: ["Cristóbal de Sylva Serrano", "Cristóbal de Sylva"], etiqueta: "Cristóbal de Sylva Serrano",
    padres: [
      { given: "Pedro", pat: "de Sylva", mat: "Rodríguez", sex: "M", ficha: "GKJZ-G7J", date: "1583", place: STGO,
        text: "Según el árbol de FamilySearch nació en 1583 y murió en 1662. Se llama \"Dn. Pedro de Sylva i Rodriguez\". Casado con Beatriz Serrano Carrasco. Padre de Cristóbal de Sylva i Serrano.",
        nota: nt("Padre", "Cristóbal de Sylva Serrano", "GKJZ-G7J", " Tratarlo como pista.") },
      { given: "Beatriz", pat: "Serrano", mat: "Carrasco", sex: "F", ficha: "GKZZ-87G", date: "1587", place: STGO,
        text: "Según el árbol de FamilySearch nació en 1587 y murió en 1662. Casada con Pedro de Sylva i Rodríguez. Madre de Cristóbal de Sylva i Serrano.",
        nota: nt("Madre", "Cristóbal de Sylva Serrano", "GKZZ-87G", " Tratarlo como pista.") },
    ],
  },
  {
    nombres: ["Francisca Ábila de la Guardia Durán de Salamanca"], etiqueta: "Francisca Ábila de la Guardia",
    padres: [
      { given: "Juan", pat: "de la Guardia", mat: "Berberana", sex: "M", ficha: "G7BG-QKH", date: "1589", place: STGO,
        text: "Según el árbol de FamilySearch nació en 1589 y murió en 1667. Casó en 1609 en Santiago con Isabel Durán de Salamanca; 4 hijos, entre ellos Francisca Ábila de la Guardia Durán de Salamanca (n. 1624).",
        nota: nt("Padre", "Francisca Ábila de la Guardia", "G7BG-QKH", " Tratarlo como pista.") },
      { given: "Isabel", pat: "Durán", mat: "de Salamanca", sex: "F", ficha: "KJ49-NRW", date: "", place: STGO,
        text: "Según el árbol de FamilySearch (KJ49-NRW) casó en 1609 en Santiago con Juan de la Guardia Berberana. Madre de Francisca Ábila de la Guardia Durán de Salamanca. La ficha no trae fechas de nacimiento ni de muerte.",
        nota: nt("Madre", "Francisca Ábila de la Guardia", "KJ49-NRW", " Sin fechas; tratarlo como pista.") },
    ],
  },
];

const HECHOS: Hecho[] = [
  { nombres: ["Roque Galdames González"], etiqueta: "Roque Galdames y Ana Agustina de Sylva", subtype: "Matrimonio (según árbol de FamilySearch)",
    date: "2 de noviembre de 1664", place: PUT, ficha: "MWK6-69T",
    text: "Casó con Ana Agustina de Sylva y Salamanca en Putaendo, según el árbol de FamilySearch (MWK6-69T y MWK6-63L; sin acta propia)." + AVISO },
  { nombres: ["Diego Galdames López Zenteno"], etiqueta: "Diego Galdames y Lorenza González", subtype: "Matrimonio (según árbol de FamilySearch)",
    date: "1620", place: LONT, ficha: "GS13-KFQ",
    text: "Casó con Lorenza González i de Medina en Lontué (Curicó), según el árbol de FamilySearch (GS13-KFQ y L6LT-3RC; ambas fichas casi sin fuentes). Tuvo estancia Parihue y 400 cuadras en Quinco." + AVISO },
  { nombres: ["Francisco Galdames de la Vega"], etiqueta: "Francisco Galdames y Elvira López Zenteno", subtype: "Matrimonio (según árbol de FamilySearch)",
    date: "c. 1586", place: VALD, ficha: "KZCM-J7M",
    text: "Casó con Elvira López Zenteno i Álvarez en Valdivia, según el árbol de FamilySearch (KZCM-J7M y LBY8-1PT; sin acta propia)." + AVISO },
  { nombres: ["Juan de la Guardia Berberana"], etiqueta: "Juan de la Guardia e Isabel Durán de Salamanca", subtype: "Matrimonio (según árbol de FamilySearch)",
    date: "1609", place: STGO, ficha: "G7BG-QKH",
    text: "Casó con Isabel Durán de Salamanca en Santiago, según el árbol de FamilySearch (G7BG-QKH y KJ49-NRW; sin acta propia)." + AVISO },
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
    if (!hijoId) { console.log(`! No encontré a ${h.etiqueta}: se salta. ¿Corriste cargar-zamora-8 con --apply?`); continue; }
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
    if (!id) { console.log(`! No encontré a ${b.etiqueta}: se salta (se crea con --apply; si falta, vuelve a correrlo).`); continue; }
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
  if (!APPLY) console.log("Si está bien, corre de nuevo con: npm run db:cargar-zamora-9 -- --apply");
  await pool.end();
}
main().catch((e) => { console.error("ERROR:", e?.message || e); process.exit(1); });
