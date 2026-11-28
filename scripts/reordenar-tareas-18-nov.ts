/**
 * Reorganiza las Tareas (18 nov 2026) con lo que dijeron las fotos.
 *  - Marca como hechas: matrimonio de Daniel 1881, bautizo de Rosa Elvira 1896, matrimonio de Juan Isidro Martínez,
 *    defunción de Juan Manuel Canelo (ya cargada).
 *  - Actualiza el texto de las que cambian (bautizo de Daniel, Juan de Dios, Juana Ibarra, Teno, Geneanet, defunción
 *    de Rosa Elvira).
 *  - Reordena: el grupo de Rosa Elvira pasa al puesto 2 (ahora hay una duda abierta sobre su madre) y el de
 *    Ruz–Martínez al 3; dentro de Rosa Elvira, primero lo gratis y en línea, después el Registro Civil.
 *  - Agrega: fecha de la partida de Juan Isidro, y el cementerio de Caleta Abarca (tumba de Isidora Valencia).
 * No borra nada. Se puede correr más de una vez.
 *
 *   npm run db:reordenar-tareas-18-nov            (prueba: lo hace y lo deshace)
 *   npm run db:reordenar-tareas-18-nov -- --apply (escribe)
 */
import dotenv from "dotenv";
import { getPool } from "../src/lib/db/pool";

dotenv.config({ path: ".env.local", quiet: true });
dotenv.config({ quiet: true });

const APPLY = process.argv.includes("--apply");
const T = "31ddebe4-5f5e-4cf7-93d5-9d415c5863b8";

type Upd = { id: string; done?: boolean; detail?: string; item_rank?: number; group_rank?: number };

const UPDATES: Upd[] = [
  // Daniel y Carmen
  { id: "37ad2bab", done: true, detail: "Ya revisado con la foto que subiste (partida 1174, San Esteban, 18 oct 1881): Daniel es «hijo natural de Carmen Zamora» (sin padre y sin «Lobos»); Natividad es hija legítima de Juan Galdames y María Mandiola; testigo Pedro Zamora." },
  { id: "80b2c968", detail: "El matrimonio de 1881 dice «hijo natural de Carmen Zamora», sin «Lobos». Aquí hay que ver si el bautizo (13 dic 1862) agrega el segundo apellido o algo que la distinga (padrinos, lugar, edad). Si dice «Lobos», la teoría pasa a confirmada. ➜ Al abrir el documento, revisa: el apellido de la madre tal como está escrito, si nombra al padre, si dice «hijo natural» y los padrinos (¿Zamora o Saavedra?)." },
  // Rosa Elvira y José Dolores: reorden + textos
  { id: "df29d42e", item_rank: 1 },
  { id: "fd149435", item_rank: 2, detail: "Imágenes de la sepultura de Luis (1906) y ¿«viuda de Canelo»?; ¿Petronila se casó con Ismael Figueroa (hijos Figueroa Montesino, 1910 y 1915)?; sepulturas de Viña del Mar 1906–1930. Ahora importa más: el bautizo de 1896 dice que la madre de Rosa Elvira es Petronila Montesino, así que saber qué fue de ella y de José Dolores ayuda a confirmar que esa Rosa Elvira es la nuestra. ➜ Al abrir el documento, revisa: el nombre exacto («Canelo», «viuda de Canelo»), edad, estado civil, lugar de sepultura y esposa o hijos." },
  { id: "5e618a5e", item_rank: 3 },
  { id: "40a817f7", item_rank: 4, detail: "Nombran a sus padres y la edad al morir: en octubre de 1975 serían 79 años si nació en 1896, y eso ayuda a confirmar que la Rosa Elvira del bautizo de Viña del Mar es la nuestra. Para pedirlo: en línea suele pedir el RUN de la persona; si no lo tienes, pide en una oficina una búsqueda por nombre indicando circunscripción, año y número de inscripción (o llama al 600 370 2000)." },
  { id: "2bf7c6a6", item_rank: 5 },
  { id: "3c1d2445", item_rank: 6 },
  { id: "3434a698", done: true, item_rank: 7, detail: "Ya revisado con la foto (Nuestra Señora de Dolores del Mar, 12 mar 1896, pp. 433-434): «Rosa Elvira, de veintitrés días nacida, hija lejítima de José Canelo i de Petronila Montesino». Falta confirmar que sea nuestra Rosa Elvira (la tradición familiar dice que su madre fue Digna Frez Carvallo)." },
  { id: "fd149435", item_rank: 2 },
  // Ruz–Martínez
  { id: "03be90bf", detail: "Ya leída la información matrimonial (San José de Curicó, 12 jul 1890, nº 265): Juan de Dios es hijo legítimo de Fermín Ruz y Juana (apellido poco legible); María Martínez es hija legítima de Juan Martínez y Francisca Ruz. Falta de la partida del 19 ago: la edad real de Juan de Dios, si era viudo y la dispensa de consanguinidad. ➜ Al abrir el documento, revisa: su edad real, si era viudo, la dispensa de consanguinidad y el lugar de nacimiento." },
  { id: "b8a04b0a", done: true, detail: "Ya revisado con la foto (Curicó, partida nº 2955, pp. 790-791): Juan Isidro Martínez, hijo legítimo de Juan Martínez y Francisca Ruz (hermano de María); Elena Varas(?), hija legítima de Mayoriano(?) Varas y Josefa Sepúlveda. Quedaron cargados los padres de Elena." },
  { id: "7fbb4d38", detail: "Subiste una foto el 18 nov (libro de bautizos de los años 1840), pero con esa letra y contraste no se lee la partida. Si puedes, sube una más cerca de la línea o anota el nombre que aparece en el margen." },
  { id: "64719dfb", detail: "Subiste una foto el 18 nov (libro de sepulturas de marzo de 1847), pero con esa letra y contraste no se lee. Si puedes, sube una más cerca de la línea del apellido (¿López o Ruz?)." },
  // Natividad / Geneanet
  { id: "01ffcd4d", detail: "Ya identificados: luisnieto (Roque Galdames González 1634–1685, casado el 2 nov 1664 con Ana Agustina Silva Salamanca, 8 hijos), antonio2012 (Ana Agustina de Sylva y Salamanca, 1646–1690, Putaendo) y matrix34 (Cristóbal Silva Serrano, 1619 – 19 dic 1689, con sus padres). Falta abrir cada ficha y mirar si cita el acta del matrimonio de 1664. Geneanet pide iniciar sesión tras pocas consultas." },
  // Trabajo mío
  { id: "f741feb6", done: true },
];

const INSERTS = [
  { group_rank: 2, group_label: "Ruz–Martínez (María Martínez Ruz y Juan de Dios Ruz Ibarra)", group_unlocks: "Desbloquea a Fermín Ruz, Juana Ibarra, Juan Martínez y Francisca Ruz, y sus ascendientes", item_rank: 6, title: "Fecha de la partida de Juan Isidro Martínez y Elena Varas (¿28 sep o 5 oct 1885?)", detail: "En la foto (Curicó, partida nº 2955) el margen parece decir «5 de octubre de 1885» y el índice da el 28 de septiembre. Revisar también el nombre del padre de Elena (¿Mayoriano Varas?). ➜ Al abrir el documento, revisa: la fecha de la partida, el nombre del padre de Elena y la edad de ambos.", channel: "familysearch", links: [] },
  { group_rank: 3, group_label: "Rosa Elvira Canelo y José Dolores Canelo", group_unlocks: "Abre Canelo, Duarte y Frez (José Canelo, Josefa Duarte, Digna Frez Carvallo)", item_rank: 8, title: "Cementerio Parroquial de Caleta Abarca (Viña del Mar): tumba de Isidora Valencia y sus hijos", detail: "Isidora Valencia fue sepultada el 23 feb 1888 en el Cementerio Parroquial de Caleta Abarca (Roma 277, Viña del Mar; el Santa Inés abrió después, en 1916). Preguntar si conservan el libro de sepulturas de 1888–1906 y si el sector antiguo sigue identificado. Datos para buscar: Isidora Valencia Araya, † 22 feb 1888; hijos sepultados 1888–1906.", channel: "internet", links: [] },
];

async function main() {
  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query("begin");
    for (const u of UPDATES) {
      const sets: string[] = [];
      const vals: unknown[] = [u.id, T];
      if (u.done !== undefined) { sets.push(u.done ? "done = true, done_at = coalesce(done_at, now())" : "done = false, done_at = null"); }
      if (u.detail !== undefined) { vals.push(u.detail); sets.push(`detail = $${vals.length}`); }
      if (u.item_rank !== undefined) { vals.push(u.item_rank); sets.push(`item_rank = $${vals.length}`); }
      if (!sets.length) continue;
      const r = await client.query(`update research_tasks set ${sets.join(", ")} where id::text like $1 || '%' and tree_id = $2`, vals);
      if (r.rowCount !== 1) throw new Error("No encontré la tarea " + u.id);
    }
    // Los rangos de grupo que escribimos arriba ya son los nuevos: Rosa Elvira = 2, Ruz–Martínez = 3.
    await client.query("update research_tasks set group_rank = 2 where tree_id=$1 and group_label like 'Rosa Elvira%'", [T]);
    await client.query("update research_tasks set group_rank = 3 where tree_id=$1 and group_label like 'Ruz%'", [T]);
    let nuevas = 0;
    for (const n of INSERTS) {
      const gr = n.group_label.startsWith("Ruz") ? 3 : 2;
      const ex = await client.query("select 1 from research_tasks where tree_id=$1 and title=$2", [T, n.title]);
      if (ex.rowCount) continue;
      await client.query(
        "insert into research_tasks(tree_id,group_rank,group_label,group_unlocks,item_rank,title,detail,links,channel) values ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9)",
        [T, gr, n.group_label, n.group_unlocks, n.item_rank, n.title, n.detail, JSON.stringify(n.links), n.channel],
      );
      nuevas++;
    }
    const chk = await client.query("select group_rank, group_label, count(*) filter (where not done)::int por_hacer, count(*) filter (where done)::int hechas from research_tasks where tree_id=$1 group by 1,2 order by 1", [T]);
    console.table(chk.rows);
    console.log("Tareas nuevas:", nuevas);
    if (APPLY) { await client.query("commit"); console.log("Listo: escrito."); }
    else { await client.query("rollback"); console.log("Prueba terminada: no se escribió nada. Para escribir: npm run db:reordenar-tareas-18-nov -- --apply"); }
  } catch (e) {
    await client.query("rollback").catch(() => {});
    console.error("Error, se deshizo todo:", e instanceof Error ? e.message : e);
    process.exitCode = 1;
  } finally { client.release(); await pool.end(); }
}
main();
