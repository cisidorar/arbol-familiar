/**
 * Quinta carga: información matrimonial de Juan Bautista Farías y Ana Luisa Ruz Martínez
 * (Parroquia de Santa Ana, Santiago, 2 mayo 1927, nº 138; imagen que mandó Cas el 2 nov 2026).
 *  - agrega a los padres de Juan Bautista (José Cipriano Farías y Aniceta del Carmen Ramírez),
 *  - un hecho "Información matrimonial" a cada uno, con testigos,
 *  - el bautizo de Juan Bautista (Curicó, sin fecha).
 * No hay enlace a la fuente (es una imagen): va descrita en el texto del hecho.
 * Usa addRelative / createEvent: queda en Administración → Historial de cambios.
 * Se puede correr más de una vez: salta lo que ya existe.
 *
 *   npm run db:cargar-zamora-5            (solo muestra qué haría)
 *   npm run db:cargar-zamora-5 -- --apply (escribe)
 *   Opcional: --correo tu@correo.cl
 */
import dotenv from "dotenv";
import { getPool } from "../src/lib/db/pool";
import { addRelative } from "../src/lib/data/relatives";
import { createEvent } from "../src/lib/data/edit";
import { validateEvent, validatePerson, type ParticipantForm } from "../src/lib/edit";

dotenv.config({ path: ".env.local", quiet: true });
dotenv.config({ quiet: true });

const APPLY = process.argv.includes("--apply");
const mailIdx = process.argv.indexOf("--correo");
const MAIL = mailIdx > 0 ? process.argv[mailIdx + 1] : null;
const LUGAR = "Parroquia de Santa Ana, Santiago, Chile";
const FECHA = "2 de mayo de 1927";
const IMG = "Imagen de la información matrimonial (Parroquia de Santa Ana, Departamento de Santiago, nº 138, 2 de mayo de 1927). Sin enlace: falta el registro de FamilySearch u otra fuente.";

type Ev = { type: string; subtype?: string; date?: string; place?: string; text?: string; participants?: ParticipantForm[] };
const evForm = (e: Ev) => ({
  type: e.type, subtype: e.subtype ?? "", date: e.date ?? "", place: e.place ?? "", text: e.text ?? "",
  sourceUrl: "", sourceTitle: "", sourceQuote: "", participants: e.participants ?? [],
});

const TESTIGOS: ParticipantForm[] = [
  { role: "Testigo", name: "Luis Mestre", personId: null },
  { role: "Testigo", name: "Carmen Ruz", personId: null },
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

async function yaTiene(personId: string, ev: Ev): Promise<boolean> {
  const { rows } = await pool.query(
    `select 1 from events where person_id = $1 and event_type = $2 and coalesce(event_subtype,'') = $3
       and coalesce(date_text,'') ilike $4 limit 1`,
    [personId, ev.type, ev.subtype ?? "", ev.type === "BAPM" ? "%" : "%1927%"]);
  return rows.length > 0;
}

async function hecho(personId: string, quien: string, ev: Ev) {
  const form = evForm(ev);
  const v = validateEvent(form);
  if (!v.ok) throw new Error(`Hecho inválido de ${quien}: ${JSON.stringify(v.errors)}`);
  if (await yaTiene(personId, ev)) { console.log(`  = ${quien}: ${ev.subtype || ev.type} ya cargado`); c.saltados++; return; }
  console.log(`  + ${quien}: ${ev.subtype || ev.type} ${ev.date ?? ""}`);
  c.hechos++;
  if (!APPLY) return;
  const e = await createEvent(treeId, personId, form, actor);
  if (!e.ok) throw new Error(`${quien} (hecho): ${e.error} ${JSON.stringify(e.errors ?? {})}`);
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

  const juanB = await buscar("Juan Bautista Farías", "Juan Bautista Farias");
  const ana = await buscar("Ana Luisa Ruz Martínez");
  if (!juanB || !ana) throw new Error(`No encontré a ${!juanB ? "Juan Bautista Farías" : "Ana Luisa Ruz Martínez"}.`);

  // 1. Padres de Juan Bautista
  console.log("— Padres de Juan Bautista Farías");
  const { rows: yaPadres } = await pool.query(
    `select 1 from family_children fc join families f on f.id = fc.family_id
     where fc.child_id = $1 and (f.partner1_id is not null or f.partner2_id is not null) limit 1`, [juanB]);
  if (yaPadres.length) { console.log("= ya tiene padres en el árbol: se salta"); c.saltados++; }
  else {
    const padres = [
      { given: "José Cipriano", surnamePat: "Farías", surnameMat: "", sex: "M" as const, isLiving: false,
        notes: "Padre de Juan Bautista Farías, según la información matrimonial de 1927 (Santa Ana, Santiago). Sin más datos." },
      { given: "Aniceta del Carmen", surnamePat: "Ramírez", surnameMat: "", sex: "F" as const, isLiving: false,
        notes: "Madre de Juan Bautista Farías, según la información matrimonial de 1927. En la imagen se lee Aniceta del Carmen Ramírez. OJO: un José Cipriano Farías de Curicó (n. 1867, hijo de Camilo Farías y María Ramírez) casó el 5 mar 1894 con Aniceta MEDINA (FamilySearch XS6D-PTJC); puede ser la misma pareja con el apellido mal escrito, o no. Falta confirmar." },
    ];
    for (const p of padres) {
      const v = validatePerson(p);
      if (!v.ok) throw new Error(`Datos inválidos en ${p.given}: ${JSON.stringify(v.errors)}`);
      console.log(`+ padre/madre de Juan Bautista: ${p.given} ${p.surnamePat}`);
      c.personas++;
      if (!APPLY) continue;
      const r = await addRelative(treeId, { relation: "parent", of: juanB, person: p }, actor);
      if (!r.ok) throw new Error(`${p.given}: ${r.error} ${JSON.stringify(r.errors ?? {})}`);
    }
  }

  // 2. Hechos
  console.log("\n— Juan Bautista Farías");
  await hecho(juanB, "Juan Bautista Farías", {
    type: "BAPM", place: "Curicó, Chile",
    text: "Declarado por él en la información matrimonial de 1927: bautizado en la parroquia de Curicó (sin libro, página ni fecha). " + IMG,
  });
  await hecho(juanB, "Juan Bautista Farías", {
    type: "EVEN", subtype: "Información matrimonial", date: FECHA, place: LUGAR, participants: TESTIGOS,
    text: "Soltero. Domiciliado en Santo Domingo 1541 (parroquia de Santa Ana). Padres: José Cipriano Farías y Aniceta del Carmen Ramírez (ver nota de ella: posible confusión con Aniceta Medina, esposa de un José Cipriano Farías en 1894). Se casaba con Ana Luisa Ruz. No sabía firmar. Testigos: Luis Mestre (natural de Melipilla, mecánico, 26 años; lo conocía hacía 6 años) y Carmen Ruz (natural de Curicó, empleada, 35 años, Bandera 654; lo conocía hacía 10 años). " + IMG,
  });

  console.log("\n— Ana Luisa Ruz Martínez");
  await hecho(ana, "Ana Luisa Ruz Martínez", {
    type: "EVEN", subtype: "Información matrimonial", date: FECHA, place: LUGAR, participants: TESTIGOS,
    text: "Soltera, 26 años. Declara: bautizada en la parroquia de Curicó el 23 de enero de 1901; vivía en la parroquia de Santa Ana desde hacía seis meses; padres Juan de Dios Ruz y María Martínez (primera vez que ella misma los declara). Se casaba con Juan Bautista Farías. No sabía firmar. Segundo testigo: Carmen Ruz, de Curicó, 35 años, que la conocía hacía 10 años; probable hermana María del Carmen Ruz Martínez (nacida en 1891), falta confirmar. " + IMG,
  });

  console.log(`\n${APPLY ? "Listo" : "Haría"}: ${c.personas} personas nuevas, ${c.hechos} hechos nuevos, ${c.saltados} ya estaban.`);
  if (!APPLY) console.log("Si está bien, corre de nuevo con: npm run db:cargar-zamora-5 -- --apply");
  await pool.end();
}
main().catch((e) => { console.error("ERROR:", e?.message || e); process.exit(1); });
