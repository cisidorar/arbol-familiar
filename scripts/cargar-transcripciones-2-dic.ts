/**
 * Transcripciones de cuatro actas subidas el 2 dic 2026: el matrimonio de 1902 (hoja entera), el permiso de sepultura
 * de Carlota Quintero (1920) y las dos hojas de la defunción de Pastora García (1885). Solo escribe
 * media.transcription, y solo si está vacía. Lectura de Claude sobre la foto: falta que una persona la revise.
 *
 *   npx tsx scripts/cargar-transcripciones-2-dic.ts            (prueba: hace todo y lo deshace)
 *   npx tsx scripts/cargar-transcripciones-2-dic.ts --apply    (escribe)
 */
import pg from "pg";
import { config } from "dotenv";
config({ path: ".env.local", quiet: true });

const REVISAR = "(Transcripción de Claude hecha sobre la foto; falta que una persona la revise. [?] = dudoso; […] = no se lee.)";

const PERMISO = [
  "Clasificación: Sepultura (permiso del Registro Civil para sepultar en el Cementerio General).",
  "Resumen: El Registro Civil de Santiago autorizó sepultar en el Cementerio General a Carlota Quinteros García, de 75 años, que murió en Cueto 95 [?] de un tumor abdominal. Su defunción es la inscripción n.º 1167. En la misma hoja hay otro permiso, de un niño de 10 meses, que no es de la familia.",
  "Transcripción:\nCircunscripción de Stgo. [Segunda circunscripción, Santiago]. N.º 2 de […].\nFecha: 26 de Abril de 1920.\nDespués de las 7 horas del día 27 del [corriente] podrá sepultarse en el Cementerio General el cadáver de Quinteros García Carlota, natural de Stgo. [?]\nSegún la inscripción núm. 1167 del Registro de Defunciones núm. 2, su edad 75 años, su estado viuda [?], y falleció en Cueto 95 [?], por causa de tumor abdominal [?].\n[Firma y timbre de la Segunda Circunscripción de Santiago, Registro Civil]\n[Arriba, en la misma hoja: permiso del 26 de abril de 1920 para Romero Figueroa Sergio, de 10 meses, fallecido en Herrera 96. No se transcribió.]",
  "Notas: El permiso dice «natural de Stgo.» (¿Santiago?), pero su bautizo es de Maipo. Su estado civil se lee con dificultad. La dirección se lee Cueto 95 o 98. Otra ficha daba como causa «tumor estomacal».",
  REVISAR,
].join("\n\n");

const TEXTOS: [prefijo: string, texto: string][] = [
  [
    "090585cd",
    ["Clasificación: Matrimonio (inscripción del Registro Civil).\n\nResumen: El 19 de febrero de 1902 se casaron ante el oficial civil Juan Balcázar (30 años, empleado) y Clorinda González (23 años), hijos de Isidoro Balcázar y Pabla Araya, y de Francisco González y Carlota Quintero. Vivían en El Escorial. Es la hoja entera, con la inscripción n.º 21, de otras personas, arriba.\n\nTranscripción:\nPáj. 5. 190[2]. Rejistro de MATRIMONIOS en la Circunscripcion de Paine, Núm. dos del Departamento de Maipo.\nN.º 22. Febrero diez y nueve [?] de mil novecientos dos, a las doce y media. Lugar: esta oficina.\nDel marido: Balcasa [?] Juan. Nacionalidad: Chileno. Edad: treinta años. Profesion: Empleado. Estado anterior: soltero.\nDe la mujer: Clorinda Gonzalez. Nacionalidad: Chilena. Edad: veinte y tres años. Profesion: ninguna. Estado anterior: soltera.\nPadres del marido: Ysidoro [?] Balcasa [?] i Pabla Araya. Residencia: Escorial de Chada [?].\nPadres de la mujer: Francisco Gonzalez i Carlota Quintero [?]. Residencia: Escorial […].\nTestigos del matrimonio: Francisco […] i Conrado Pérez [?].\n[Firmas; oficial civil Teodoro [?] Rojas [?]]\n\n[Arriba, en la misma hoja: inscripción n.º 21, de otra pareja (Soto [?] y Rosa Vergara, vecinos de Hospital). No se transcribió.]\n\nNotas: La tinta está muy tenue y varias palabras se leen con dificultad. Es la misma página que otras dos fotos de esta ficha y de la de Juan Balcázar.", REVISAR].join("\n\n"),
  ],
  ["78684f51", PERMISO],
  [
    "940db14a",
    ["Clasificación: Defunción (inscripción del Registro Civil).\n\nResumen: Pastora García Marchán murió en el hospital de San Borja, en Santiago, el 25 de febrero de 1885 a las doce de la noche, de «senectud» (vejez). El acta sigue en la hoja siguiente: dice que estaba casada con José González y que tenía 68 años. En esta hoja hay además otras inscripciones, que no se transcribieron.\n\nTranscripción:\nPág. 323. Registro de defunciones, Santiago, 1885 [?].\nN.º 733. Pastorisa Garcia y Marchan.\nPastorisa Garcia falleció en el hospital de San Borja el veinte y cinco de febrero a las doce de la noche de senectud. Parte número ciento […] [sigue en la hoja siguiente].\n\nNotas: El acta escribe «Pastorisa». La inscripción empieza al final de esta hoja y continúa en la 324. Las otras inscripciones de la hoja (n.º 730 a 732) son de otras personas.", REVISAR].join("\n\n"),
  ],
  [
    "f922bfe4",
    ["Clasificación: Defunción (inscripción del Registro Civil).\n\nResumen: Continuación de la inscripción de Pastora García Marchán (1885): estaba casada con José González, de Lo Jara [?], era chamantera (tejía chamantos), vivía en Río Clarillo, tenía 68 años y era hija de Isidro García y Lucía Marchán.\n\nTranscripción:\nPág. 324.\n[Continuación del n.º 733:] …de dicha noche, casada con José Gonzales, de Lo Jara [?], chamantera, domiciliada en Rio Clarillo, de sesenta y ocho años, hija de Isidro Garcia y de Lucia Marchan.\n[Firma] O. del R. C. [oficial del Registro Civil]\n\n[Las inscripciones siguientes (n.º 734 y 735, y el comienzo del 736) son de otras personas y no se transcribieron.]\n\nNotas: El acta la dice casada con José González, pero en 1846 se casó con Pedro Quintero: puede ser un segundo matrimonio o un error. Sus padres coinciden con los de la ficha. En la misma hoja, el n.º 734 es de una mujer viuda de un Andrés Riquelme: está en esta hoja por casualidad, sin relación conocida.", REVISAR].join("\n\n"),
  ],
];

async function main() {
  const apply = process.argv.includes("--apply");
  const url = (process.env.DATABASE_URL || process.env.SUPABASE_DATABASE_URL)!;
  const c = new pg.Client({ connectionString: url, ssl: /localhost|127\.0\.0\.1/.test(url) ? false : { rejectUnauthorized: false } });
  await c.connect();
  try {
    await c.query("begin");
    for (const [prefijo, texto] of TEXTOS) {
      const r = await c.query(`update media set transcription = $2 where left(id::text, 8) = $1 and coalesce(transcription, '') = '' returning title`, [prefijo, texto]);
      if (r.rowCount !== 1) throw new Error(`${prefijo}: esperaba 1 foto sin texto y hay ${r.rowCount}`);
      console.log(prefijo, r.rows[0].title);
    }
    await c.query(apply ? "commit" : "rollback");
    console.log(apply ? "Guardadas." : "Prueba correcta. No se guardó nada.");
  } catch (e) {
    await c.query("rollback");
    throw e;
  } finally {
    await c.end();
  }
}
main();
