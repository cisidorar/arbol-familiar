/**
 * Integra en la ficha de Carlota de las Mercedes Quintero García lo que mandó el Cementerio General y el permiso
 * de sepultura del Registro Civil (2 dic 2026). Cuatro cosas:
 *   1. Transcripción de la foto del permiso (estaba vacía).
 *   2. La foto de la carta del cementerio conserva el texto tal como se copió, y suma clasificación, resumen y las
 *      notas con lo que no coincide con los otros documentos.
 *   3. Títulos de las dos fotos (las dos decían «Defunción»).
 *   4. Textos de su defunción y su sepultura.
 * No cambia fechas de nacimiento ni defunción, ni vínculos. Antes de escribir guarda lo que había.
 *
 *   npx tsx scripts/ordenar-carlota.ts            (prueba: muestra antes y después, y lo deshace)
 *   npx tsx scripts/ordenar-carlota.ts --apply    (escribe)
 */
import pg from "pg";
import { config } from "dotenv";
import { writeFileSync } from "node:fs";
config({ path: ".env.local", quiet: true });

const REVISAR = "(Transcripción de Claude hecha sobre la foto; falta que una persona la revise. [?] = dudoso; […] = no se lee.)";

const PERMISO = [
  "Clasificación: Sepultura (permiso del Registro Civil para sepultar en el Cementerio General).",
  "Resumen: El Registro Civil de Santiago autorizó sepultar en el Cementerio General a Carlota Quinteros García, de 75 años, que murió en Cueto 95 [?] de un tumor abdominal. Su defunción es la inscripción n.º 1167. En la misma hoja hay otro permiso, de un niño de 10 meses, que no es de la familia.",
  "Transcripción:\nCircunscripción de Stgo. [Segunda circunscripción, Santiago]. N.º 2 de […].\nFecha: 26 de Abril de 1920.\nDespués de las 7 horas del día 27 del [corriente] podrá sepultarse en el Cementerio General el cadáver de Quinteros García Carlota, natural de Stgo. [?]\nSegún la inscripción núm. 1167 del Registro de Defunciones núm. 2, su edad 75 años, su estado viuda [?], y falleció en Cueto 95 [?], por causa de tumor abdominal [?].\n[Firma y timbre de la Segunda Circunscripción de Santiago, Registro Civil]\n[Arriba, en la misma hoja: permiso del 26 de abril de 1920 para Romero Figueroa Sergio, de 10 meses, fallecido en Herrera 96. No se transcribió.]",
  "Notas: El permiso dice «natural de Stgo.» (¿Santiago?), pero su bautizo es de Maipo. Su estado civil se lee con dificultad. La dirección se lee Cueto 95 o 98. Otra ficha daba como causa «tumor estomacal».",
  REVISAR,
].join("\n\n");

/** El texto que mandó el cementerio, tal como se copió en la ficha. */
const CARTA_ORIGINAL = `"Revisado nuestros  registros se pudo establecer que Carlota de las Mercedes Quintero García  estuvo sepultada en el nicho 1067 del sector Norte Piedra desde el 27.abril.1930 , con fecha 11.Octubre.1982 llego a ocupar este Nicho don Jose Rivera S., en esta mismo documento se señala  que doña Carlota Quintero García ya no habría  seguido sepultada en este nicho.\r\n\r\nAtte.\r\n\r\nLeonardo Cornejo Reyes\r\n\r\nEncargado de  archivo\r\n\r\nCementerio General"`;

const CARTA = [
  "Clasificación: Sepultura (carta del Cementerio General y ficha del registro de nichos).",
  "Resumen: El Cementerio General informa que Carlota Quintero García estuvo sepultada en el nicho 1067 de la galería Norte Piedra y que después ese nicho lo ocupó otra persona: ella ya no estaría ahí. No se sabe dónde están hoy sus restos.",
  `Transcripción:\nCarta del Cementerio General, tal como se copió:\n${CARTA_ORIGINAL}\n\nFicha del registro de nichos (la imagen):\nRegistro de Nichos Adultos. Galería: Norte Piedra. N.º 1067. [Etiqueta rosada: 1067–1092]\n11-10-56 José Rivera S. — comprobante 27978 — Perp.\n2.7.07 Reducción José Rivera — comprobante 194251 — Sol. 39076\n2.7.07 Rosa Torres Valdés — comprobante 194252 — Unión cónyuges`,
  "Notas: Las fechas no coinciden. El texto copiado dice que Carlota estuvo sepultada desde el 27 de abril de 1930 y que el nicho lo ocupó otra persona el 11 de octubre de 1982. Pero el permiso del Registro Civil es del 26 de abril de 1920 (el entierro, desde el 27) y la ficha del nicho anota a José Rivera el 11-10-56. Conviene mirar la carta original. La ficha no nombra a Carlota, y la ficha de FamilySearch daba el nicho 1069.",
  REVISAR,
].join("\n\n");

const TITULO_PERMISO = "Permiso de sepultura de Carlota de las Mercedes Quintero García, Cementerio General, 26 abr 1920";
const TITULO_CARTA = "Carta del Cementerio General sobre el nicho de Carlota de las Mercedes Quintero García (nicho 1067, Norte Piedra)";

const DEAT_TEXTO = "Murió de un tumor en el abdomen. El permiso de sepultura dice «tumor abdominal»; otra ficha decía «estomacal».\nEdad aproximada al morir: 75 años (nacería aprox. en 1845).\nDudas: la dirección se lee Cueto 95 o 98.";
// "Ubicación en el cementerio:" es lo que la ficha muestra como «Tumba».
const BURI_TEXTO = "Ubicación en el cementerio: galería Norte Piedra, nicho 1067, desde el 27 de abril de 1920. Después otra persona ocupó el nicho y el cementerio informa que ella ya no estaría ahí: no se sabe dónde están hoy sus restos.\nDudas: FamilySearch daba el nicho 1069, y las fechas de la carta del cementerio no coinciden con los documentos (ver las notas de la foto).";

async function main() {
  const apply = process.argv.includes("--apply");
  const url = (process.env.DATABASE_URL || process.env.SUPABASE_DATABASE_URL)!;
  const c = new pg.Client({ connectionString: url, ssl: /localhost|127\.0\.0\.1/.test(url) ? false : { rejectUnauthorized: false } });
  await c.connect();
  const antes: Record<string, unknown>[] = [];
  const uno = async (sql: string, args: unknown[], que: string) => {
    const { rows } = await c.query(sql, args);
    if (rows.length !== 1) throw new Error(`${que}: esperaba 1 y hay ${rows.length}`);
    return rows[0];
  };
  const mostrar = (que: string, viejo: unknown, nuevo: unknown) =>
    console.log(`\n## ${que}\n  ANTES : ${String(viejo ?? "(vacío)").replace(/\r?\n/g, " ⏎ ").slice(0, 700)}\n  DESPUÉS: ${String(nuevo ?? "(vacío)").replace(/\r?\n/g, " ⏎ ").slice(0, 1100)}`);
  try {
    await c.query("begin");
    const foto = (p: string) => uno(`select id, title, transcription from media where left(id::text, 8) = $1 and title like '%Carlota%'`, [p], `foto ${p}`);

    const f1 = await foto("78684f51");
    antes.push({ tabla: "media", id: f1.id, title: f1.title, transcription: f1.transcription });
    // La transcripción del permiso se guarda con scripts/cargar-transcripciones-2-dic.ts; aquí solo se completa si falta.
    mostrar("Foto del permiso · transcripción", f1.transcription ? "(ya tiene)" : null, f1.transcription ? "(se deja como está)" : PERMISO);
    mostrar("Foto del permiso · título", f1.title, TITULO_PERMISO);
    await c.query(`update media set transcription = coalesce(nullif(transcription, ''), $2), title = $3 where id = $1`, [f1.id, PERMISO, TITULO_PERMISO]);

    const f2 = await foto("d4ef14a4");
    if (!String(f2.transcription).includes("Revisado nuestros")) throw new Error("el texto de la carta cambió");
    if (String(f2.transcription).trim() !== CARTA_ORIGINAL.trim()) throw new Error("el texto de la carta ya no es el original que se copió");
    antes.push({ tabla: "media", id: f2.id, title: f2.title, transcription: f2.transcription });
    mostrar("Foto de la carta del cementerio · transcripción (el texto copiado se conserva igual)", f2.transcription, CARTA);
    mostrar("Foto de la carta del cementerio · título", f2.title, TITULO_CARTA);
    await c.query(`update media set transcription = $2, title = $3 where id = $1`, [f2.id, CARTA, TITULO_CARTA]);

    const d = await uno(`select e.id, e.description from events e join person_names n on n.person_id = e.person_id and n.is_primary where left(e.id::text, 6) = '41fdb4' and n.display_name like 'Carlota%'`, [], "defunción");
    antes.push({ tabla: "events", id: d.id, description: d.description });
    mostrar("Defunción · texto", d.description, DEAT_TEXTO);
    await c.query(`update events set description = $2, origin = 'manual', updated_at = now() where id = $1`, [d.id, DEAT_TEXTO]);

    const b = await uno(`select e.id, e.description, e.date_text, e.date_from, e.date_to from events e join person_names n on n.person_id = e.person_id and n.is_primary where left(e.id::text, 6) = 'd50e0a' and n.display_name like 'Carlota%'`, [], "sepultura");
    antes.push({ tabla: "events", id: b.id, description: b.description, date_text: b.date_text, date_from: b.date_from, date_to: b.date_to });
    mostrar("Sepultura · texto", b.description, BURI_TEXTO);
    mostrar("Sepultura · fecha", b.date_text, "27 APR 1920");
    await c.query(`update events set description = $2, date_text = '27 APR 1920', date_from = '1920-04-27', date_to = '1920-04-27', origin = 'manual', updated_at = now() where id = $1`, [b.id, BURI_TEXTO]);

    if (apply) {
      const copia = "data/carlota-antes.json";
      writeFileSync(copia, JSON.stringify(antes, null, 1), { flag: "wx" });
      await c.query("commit");
      console.log(`\n\nGuardado. Lo anterior quedó en ${copia}`);
    } else {
      await c.query("rollback");
      console.log("\n\nPrueba correcta. No se guardó nada.");
    }
  } catch (e) {
    await c.query("rollback");
    throw e;
  } finally {
    await c.end();
  }
}
main();
