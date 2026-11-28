/**
 * Cuarta carga de la rama Zamora (investigación del 21 oct y 1 nov 2026, ver
 * claude/natividad-galdames-padres-21-oct.md y claude/natividad-actualizacion-1-nov.md):
 *  - hijos que faltan de Daniel Zamora y Natividad (Enrique, María Senovia),
 *  - hermanos de Natividad (Marcelino, Domitila, Belisario),
 *  - hechos de Natividad, de su madre Santos Mandiola y de su padre Juan Galdamez.
 * Usa addRelative / createEvent: queda en Administración → Historial de cambios.
 * Se puede correr más de una vez: salta lo que ya existe. Lo dudoso va escrito en el texto del hecho.
 *
 *   npm run db:cargar-zamora-4            (solo muestra qué haría)
 *   npm run db:cargar-zamora-4 -- --apply (escribe)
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
const SE = "San Esteban, Aconcagua, Chile";
const SF = "San Felipe, Aconcagua, Chile";
const REG = "Chile, Registro Civil, 1880-1933 (FamilySearch)";
const PARR = "Chile, registros parroquiales y diocesanos, 1633-2015 (FamilySearch)";
const BAU = "Chile, bautismos, 1585-1932 (FamilySearch)";
const MAT = "Chile, matrimonios, 1579-1930 (FamilySearch)";

type Ev = { type: string; subtype?: string; date?: string; place?: string; text?: string; sourceUrl: string; sourceTitle: string };
const evForm = (e: Ev) => ({
  type: e.type, subtype: e.subtype ?? "", date: e.date ?? "", place: e.place ?? "", text: e.text ?? "",
  sourceUrl: e.sourceUrl, sourceTitle: e.sourceTitle, sourceQuote: "", participants: [],
});

const pool = getPool();
let treeId = "";
let actor = { id: "", name: "" };
const c = { personas: 0, hechos: 0, saltados: 0 };

/** Busca una persona por cualquiera de sus nombres posibles. null si no hay; error si hay varias. */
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
    `select 1 from citations ci join sources s on s.id = ci.source_id join events e on e.id = ci.event_id
     where e.person_id = $1 and s.url = $2 and e.event_type = $3 limit 1`, [personId, ev.sourceUrl, ev.type]);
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

type Nuevo = { given: string; sex: "M" | "F"; pat: string; mat: string; nota: string; hechos: Ev[] };

/** Crea a la persona como hermana de `de` (si no existe) y le carga sus hechos. */
async function hermano(de: string, deNombre: string, n: Nuevo) {
  const display = `${n.given} ${n.pat} ${n.mat}`;
  let id = await buscar(display);
  if (id) { console.log(`= ya existe: ${display}`); c.saltados++; }
  else {
    const person = { given: n.given, surnamePat: n.pat, surnameMat: n.mat, sex: n.sex, isLiving: false, notes: n.nota };
    const v = validatePerson(person);
    if (!v.ok) throw new Error(`Datos inválidos en ${display}: ${JSON.stringify(v.errors)}`);
    console.log(`+ hermano/a de ${deNombre}: ${display}`);
    c.personas++;
    if (!APPLY) return;
    const r = await addRelative(treeId, { relation: "sibling", of: de, person }, actor);
    if (!r.ok) throw new Error(`${display}: ${r.error} ${JSON.stringify(r.errors ?? {})}`);
    id = r.id;
  }
  for (const ev of n.hechos) await hecho(id!, display, ev);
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

  // 1. Hijos de Daniel y Natividad que faltan
  const manuel = await buscar("Manuel Jesús Zamora Galdamez", "Manuel Zamora Galdamez", "Manuel Zamora Galdames");
  if (!manuel) throw new Error('No encontré a Manuel (probé Manuel Jesús Zamora Galdamez / Manuel Zamora Galdamez).');
  console.log("— Hijos de Daniel Zamora y Natividad");
  await hermano(manuel, "Manuel", {
    given: "Enrique", sex: "M", pat: "Zamora", mat: "Galdamez",
    nota: "Hijo de Daniel Zamora y Natividad Galdamez. Dos índices del mismo nacimiento (Q2SL-WNWF y Q245-TP4N).",
    hechos: [{ type: "BIRT", date: "10 de octubre de 1895", place: SE, text: "Inscripción civil de nacimiento. Falta ver el acta.", sourceUrl: FS("Q2SL-WNWF"), sourceTitle: REG }],
  });
  await hermano(manuel, "Manuel", {
    given: "María Senovia", sex: "F", pat: "Zamora", mat: "Galdamez",
    nota: "Nombre como lo indexa FamilySearch (Senovia, quizás Zenobia). Hija de Daniel Zamora y Natividad Galdamez.",
    hechos: [{ type: "BAPM", date: "6 de septiembre de 1899", place: SE, text: "El índice anota por error nacimiento \"1633\" (es el año inicial de la colección). Falta ver el acta.", sourceUrl: FS("6ZHY-RT8W"), sourceTitle: PARR }],
  });

  // 2. Natividad y sus hermanos
  const natividad = await buscar("Natividad Galdamez Mandiola", "Natividad Galdames Mandiola", "Natividad Galdames", "Natividad Galdamez");
  console.log("\n— Natividad");
  if (!natividad) console.log("! No encontré a Natividad (probé Galdamez/Galdames Mandiola): se salta ella y sus hermanos.");
  else {
    await hecho(natividad, "Natividad", {
      type: "EVEN", subtype: "Nombre en actas de sus hijos", place: SE, date: "15 de julio de 1892",
      text: "En la inscripción de nacimiento de su hijo Miguel (certificado 273, página 92) figura como \"Natividad Mandiola\", esposa de Daniel Zamora: usaba también el apellido de su madre. En otras actas es Galdame/Galdamez/Galdamez y Mandiola. Su bautizo, matrimonio y defunción siguen sin encontrarse.",
      sourceUrl: FS("Q2S2-ZBN8"), sourceTitle: REG,
    });
    const P = "Hijo/a de Juan Galdames (Galdamez) y Santos Mandiola, según las actas. Hermano/a de Natividad.";
    await hermano(natividad, "Natividad", {
      given: "Domitila", sex: "F", pat: "Galdamez", mat: "Mandiola", nota: P + " Casada con Perfecto Espinosa Vegas (hijo de Juan Espinosa y Micaela Vegas).",
      hechos: [
        { type: "EVEN", subtype: "Matrimonio religioso", date: "8 de octubre de 1888", place: SE, text: "Con Perfecto Espinoza. Padres de ella: Juan Galdamez y Santos Mandiola.", sourceUrl: FS("FV91-LGS"), sourceTitle: MAT },
        { type: "EVEN", subtype: "Matrimonio civil", date: "1900", place: SE, text: "Certificado 2, página 2. Con Perfecto Espinosa Vegas. Padres de ella: Santos Mandiola y Juan Galdames.", sourceUrl: FS("QVM2-N9JM"), sourceTitle: REG },
      ],
    });
  }

  // 3. Madre: Santos Mandiola
  console.log("\n— Madre de Natividad");
  const madre = await buscar("Maria Mandiola", "María Mandiola", "Santos Mandiola", "María de los Santos Mendiola Herrera", "Maria Mandiola Herrera");
  if (!madre) console.log("! No encontré a la madre (Maria/Santos Mandiola): se salta.");
  else {
    await hecho(madre, "Santos Mandiola", { type: "BAPM", date: "11 de julio de 1819", place: SF, text: "María de los Santos, nacida en noviembre de 1818 (según el árbol de FamilySearch). Hija de Manuel Mendiola y Tadea Herrera. Es la misma que muere en San Esteban en 1898 según la edad (82 años) y los padres del acta de defunción.", sourceUrl: FS("FJQ7-GMZ"), sourceTitle: BAU });
    await hecho(madre, "Santos Mandiola", { type: "DEAT", date: "19 de julio de 1898", place: SE, text: "82 años; certificado 143, página 72. El acta nombra a sus padres (Manuel Mindiola y Tadea Herrera) y como cónyuge a Juan Espinosa, no a Juan Galdames: ver la nota del padre. No confundir con la Santos Mandiola muerta en Los Andes en 1887 (Q2SL-7LWM).", sourceUrl: FS("QVM2-N93S"), sourceTitle: REG });
  }

  // 4. Padre
  console.log("\n— Padre de Natividad");
  const padre = await buscar("Juan Galdamez", "Juan Galdames");
  if (!padre) console.log("! No encontré a Juan Galdamez: se salta.");
  else {
    await hecho(padre, "Juan Galdamez", {
      type: "EVEN", subtype: "Nombrado como padre en actas de sus hijos", place: SE, date: "1900",
      text: "Figura como esposo de Santos Mandiola en el matrimonio de Domitila (1888 y 1900) y en los registros de Marcelino, Belisario y José María. DUDA: el árbol de FamilySearch casa a Santos con Juan ESPINOSA el 21 de agosto de 1837 en San Felipe, y su acta de defunción también dice Espinosa. Sin resolver si fue otra unión con un Juan Galdames. No se encontró bautizo, matrimonio ni defunción propios.",
      sourceUrl: FS("QVM2-N9JM"), sourceTitle: REG,
    });
  }

  console.log(`\n${APPLY ? "Listo" : "Haría"}: ${c.personas} personas nuevas, ${c.hechos} hechos nuevos, ${c.saltados} ya estaban.`);
  if (!APPLY) console.log("Si está bien, corre de nuevo con: npm run db:cargar-zamora-4 -- --apply");
  await pool.end();
}
main().catch((e) => { console.error("ERROR:", e?.message || e); process.exit(1); });
