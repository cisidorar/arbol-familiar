/**
 * Ordena la rama de José Dolores Canelo Duarte (revisión del 14 nov 2026).
 *  - Gemelos Luis Alberto y Pedro Pablo: nacimiento al 4 de junio de 1902 (según el bautizo; el 5 es la inscripción
 *    civil) y su bautizo del 29 de junio de 1902 con el enlace a FamilySearch (madre: Petronila Montesino).
 *  - Enrique Canelo (n. 7 jun 1900, Viña del Mar, cert. 189 p. 45): hijo de José Canelo en el acta; se agrega como
 *    hijo de José Dolores sin madre anotada y con la nota de que falta confirmarlo.
 *  - Notas: «probable madre: Petronila Montesinos, sin confirmar» en José Alberto, María y la Juana de 1892 (siguen
 *    sin madre en el árbol: sin acta no se da por hecho); José Dolores (última mención 1906, defunción sin
 *    encontrar, los «Dolores Canelo» sepultados 1904-1917 son mujeres); Luis Canelo Montecinos (se quita la
 *    hipótesis del fallecimiento de 1904, ya descartada).
 * No borra ni mueve a nadie. Se puede correr más de una vez (salta lo ya hecho).
 *
 *   npm run db:ordenar-jose-dolores            (solo muestra qué haría)
 *   npm run db:ordenar-jose-dolores -- --apply (escribe)
 *   Opcional: --correo tu@correo.cl
 */
import dotenv from "dotenv";
import { getPool } from "../src/lib/db/pool";
import { addRelative } from "../src/lib/data/relatives";
import { createEvent, updateEvent, logChange, transaction } from "../src/lib/data/edit";
import { validateEvent, validatePerson } from "../src/lib/edit";

dotenv.config({ path: ".env.local", quiet: true });
dotenv.config({ quiet: true });

const APPLY = process.argv.includes("--apply");
const mailIdx = process.argv.indexOf("--correo");
const MAIL = mailIdx > 0 ? process.argv[mailIdx + 1] : null;
const ARK = (id: string) => `https://www.familysearch.org/ark:/61903/1:1:${id}`;
const VINA = "Viña del Mar, Valparaíso, Chile";
const pool = getPool();

const JOSE = "e67d782c-d83d-4e1a-a5f8-ed4bbab7debe";
const LUIS = "04bb1ae1-b0f7-45f2-8115-fb2f32531529";
const ALBERTO = "15903337-1e38-40c3-9c07-0bab2b3e03f9";
const MARIA = "756a363d-305d-4199-acd5-d352e84b011c";
const JUANA92 = "d9d6fe37-e70c-470f-b827-2d1c0130dffe";
const LUIS_ALBERTO = "0abaab47-05ec-41d8-a7a3-1390101093c3";
const PEDRO_PABLO = "b5539840-192d-40d9-ab09-35fad786bf15";

const PROBABLE_MADRE =
  "Probable madre: Petronila Montesinos (casada con José Dolores Canelo desde el 28 de agosto de 1890), sin acta que la nombre; falta confirmar.";

let treeId = "";
let actor = { id: "", name: "" };
const c = { personas: 0, hechos: 0, notas: 0, saltados: 0 };

async function nombre(id: string): Promise<string> {
  const { rows } = await pool.query(
    `select n.display_name from persons p join person_names n on n.person_id = p.id and n.is_primary where p.tree_id = $1 and p.id = $2`,
    [treeId, id],
  );
  if (!rows[0]) throw new Error(`No encontré a la persona ${id}. ¿Es la base correcta?`);
  return rows[0].display_name as string;
}

/** Cambia la nota de una persona. `hacer` recibe la nota de hoy y devuelve la nueva (o null si no hay nada que hacer). */
async function nota(id: string, hacer: (hoy: string) => string | null) {
  const nom = await nombre(id);
  const { rows } = await pool.query(`select notes from persons where id = $1`, [id]);
  const hoy = ((rows[0]?.notes as string | null) ?? "").trim();
  const nueva = hacer(hoy);
  if (nueva == null || nueva === hoy) { console.log(`= ${nom}: la nota ya está`); c.saltados++; return; }
  console.log(`+ Nota de ${nom}: ${nueva}`);
  c.notas++;
  if (!APPLY) return;
  await transaction(async (client) => {
    await client.query(`update persons set notes = $2, edited_at = now(), edited_by = $3 where id = $1`, [id, nueva, actor.id]);
    await logChange(client, {
      treeId, actor, personId: id, entity: "person", entityId: id, action: "update",
      before: { notes: hoy || null }, after: { notes: nueva },
    });
  });
}

async function bautizoGemelo(id: string, ark: string, otros: string) {
  const nom = await nombre(id);
  // 1) el nacimiento pasa al 4 de junio
  const { rows: b } = await pool.query(
    `select e.id, e.date_text, e.description, pl.raw_text as place
     from events e left join places pl on pl.id = e.place_id
     where e.person_id = $1 and e.event_type = 'BIRT' limit 1`, [id]);
  if (!b[0]) throw new Error(`${nom} no tiene nacimiento.`);
  if (/^4 JUN 1902/i.test(String(b[0].date_text ?? ""))) {
    console.log(`= ${nom}: el nacimiento ya dice 4 de junio`); c.saltados++;
  } else {
    const { rows: src } = await pool.query(
      `select s.title, s.url, ci.transcription as quote from citations ci join sources s on s.id = ci.source_id
       where ci.event_id = $1 and s.url is not null order by ci.created_at limit 1`, [b[0].id]);
    const base = String(b[0].description ?? "").trim();
    const aviso = "Nació el 4 de junio de 1902 según su bautizo; el 5 de junio es la fecha de inscripción del acta civil.";
    const form = {
      type: "BIRT", subtype: "", date: "4 de junio de 1902", place: (b[0].place as string | null) ?? VINA,
      text: base ? `${base} ${aviso}` : aviso,
      sourceTitle: src[0]?.title ?? "", sourceUrl: src[0]?.url ?? "", sourceQuote: src[0]?.quote ?? "",
      participants: [], review: "", reviewNote: "",
    };
    const v = validateEvent(form, "5 de junio de 1902");
    if (!v.ok) throw new Error(`Nacimiento de ${nom} inválido: ${JSON.stringify(v.errors)}`);
    console.log(`+ ${nom}: nacimiento 5 → 4 de junio de 1902 (según el bautizo)`);
    c.hechos++;
    if (APPLY) {
      const r = await updateEvent(treeId, b[0].id as string, form, actor);
      if (!r.ok) throw new Error(`${nom} (nacimiento): ${r.error} ${JSON.stringify(r.errors ?? {})}`);
    }
  }
  // 2) su bautizo
  const { rows: yaBap } = await pool.query(
    `select 1 from events where person_id = $1 and event_type = 'BAPM' limit 1`, [id]);
  if (yaBap.length) { console.log(`= ${nom}: ya tiene bautizo`); c.saltados++; return; }
  const bap = {
    type: "BAPM", subtype: "", date: "29 de junio de 1902", place: "",
    text: `Bautizado el 29 de junio de 1902, nacido el 4 de junio. Padre: José Dolores Canelo. Madre: Petronila Montesino. ` +
      `El índice nombra además a ${otros} (probables padrinos; el índice no dice el rol ni el lugar).`,
    sourceUrl: ARK(ark), sourceTitle: "Chile, registros parroquiales y diocesanos, 1633-2015 (FamilySearch)", sourceQuote: "", participants: [],
  };
  const vb = validateEvent(bap);
  if (!vb.ok) throw new Error(`Bautizo de ${nom} inválido: ${JSON.stringify(vb.errors)}`);
  console.log(`+ ${nom}: bautizo 29 de junio de 1902 (${ARK(ark)})`);
  c.hechos++;
  if (!APPLY) return;
  const r = await createEvent(treeId, id, bap, actor);
  if (!r.ok) throw new Error(`${nom} (bautizo): ${r.error} ${JSON.stringify(r.errors ?? {})}`);
}

async function enrique() {
  const { rows: ya } = await pool.query(
    `select p.id from persons p join person_names n on n.person_id = p.id
     join family_children fc on fc.child_id = p.id join families f on f.id = fc.family_id
     where p.tree_id = $1 and lower(n.display_name) like 'enrique canelo%' and $2 in (f.partner1_id, f.partner2_id) group by p.id`,
    [treeId, JOSE]);
  if (ya.length) { console.log("= Enrique Canelo: ya está como hijo de José Dolores"); c.saltados++; return; }
  const person = {
    given: "Enrique", surnamePat: "Canelo", surnameMat: "", sex: "M", isLiving: false,
    notes: "El acta civil de su nacimiento nombra solo al padre, José Canelo. Se agrega como hijo de José Dolores Canelo Duarte porque nació en Viña del Mar en 1900, donde vivía; falta confirmarlo. Madre sin anotar (probable: Petronila Montesinos).",
  };
  const ev = {
    type: "BIRT", subtype: "", date: "7 de junio de 1900", place: VINA,
    text: "Inscripción de nacimiento, certificado 189, página 45. El índice solo nombra al padre, José Canelo.",
    sourceUrl: ARK("Q2SG-1LNH"), sourceTitle: "Chile, Registro Civil, 1880-1933 (FamilySearch)", sourceQuote: "", participants: [],
  };
  const vp = validatePerson(person);
  const ve = validateEvent(ev);
  if (!vp.ok || !ve.ok) throw new Error(`Enrique inválido: ${JSON.stringify(!vp.ok ? vp.errors : !ve.ok ? ve.errors : "")}`);
  console.log(`+ Enrique Canelo, hijo de José Dolores (sin madre anotada), nacido el 7 de junio de 1900 en Viña del Mar (${ev.sourceUrl})`);
  c.personas++; c.hechos++;
  if (!APPLY) return;
  const r = await addRelative(treeId, { relation: "child", of: JOSE, person }, actor);
  if (!r.ok) throw new Error(`Enrique: ${r.error} ${JSON.stringify(r.errors ?? {})}`);
  const e = await createEvent(treeId, r.id, ev, actor);
  if (!e.ok) throw new Error(`Enrique (nacimiento): ${e.error} ${JSON.stringify(e.errors ?? {})}`);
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

  const esperado: [string, RegExp][] = [
    [JOSE, /^jos[eé] dolores canelo/i], [LUIS, /^luis canelo/i], [ALBERTO, /^jose alberto canelo/i], [MARIA, /^mar[ií]a canelo/i],
    [JUANA92, /^juana canelo/i], [LUIS_ALBERTO, /^luis alberto canelo/i], [PEDRO_PABLO, /^pedro pablo canelo/i],
  ];
  for (const [id, re] of esperado) {
    const n = await nombre(id);
    if (!re.test(n)) throw new Error(`El id ${id} es "${n}", no el que esperaba. No toco nada.`);
  }

  console.log("— Gemelos de 1902");
  await bautizoGemelo(LUIS_ALBERTO, "6ZT5-6PSJ", "Serafín Vergara, Juana Rosa Silva y Luís Antonio Plutas");
  await bautizoGemelo(PEDRO_PABLO, "6ZT5-6PSP", "Fidel González, Laurentina González y Luís Antonio Iglesias L.");

  console.log("\n— Enrique");
  await enrique();

  console.log("\n— Notas");
  for (const id of [ALBERTO, MARIA, JUANA92]) {
    await nota(id, (hoy) => {
      if (/Petronila/i.test(hoy)) return null;
      return hoy ? `${hoy.replace(/\.$/, "")}. ${PROBABLE_MADRE}` : `Madre no declarada en el índice. ${PROBABLE_MADRE}`;
    });
  }
  await nota(JOSE, (hoy) => {
    if (/1906/.test(hoy)) return null;
    const add = "Última mención conocida: agosto de 1906 (sepultura de su hijo Luis, que aún lo nombra como padre). No se encontró su defunción: los «Dolores Canelo» sepultados en 1904, 1911, 1912 y 1917 figuran como mujeres en el índice de FamilySearch, no son él.";
    return hoy ? `${hoy.replace(/\.$/, "")}. ${add}` : add;
  });
  await nota(LUIS, (hoy) => {
    if (!/póstumo/i.test(hoy)) return null;
    return "Murió al año de edad (sepultado el 14 de agosto de 1906). Su sepultura aún nombra a José Dolores Canelo como padre.";
  });

  console.log(`\n${APPLY ? "Listo" : "Haría"}: ${c.personas} persona nueva, ${c.hechos} hechos, ${c.notas} notas, ${c.saltados} saltados.`);
  if (!APPLY) console.log("Si está bien, corre de nuevo con: npm run db:ordenar-jose-dolores -- --apply");
  await pool.end();
}
main().catch((e) => { console.error("ERROR:", e?.message || e); process.exit(1); });
