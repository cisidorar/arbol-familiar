/**
 * Transcripciones de las dos fotos subidas el 30 nov 2026 (rama Ruz Martínez). Solo escribe media.transcription,
 * y solo si está vacía. Lectura de Claude sobre la foto: falta que una persona la revise.
 *
 *   npx tsx scripts/cargar-transcripciones-30-nov.ts            (prueba: hace todo y lo deshace)
 *   npx tsx scripts/cargar-transcripciones-30-nov.ts --apply    (escribe)
 */
import pg from "pg";
import { config } from "dotenv";
config({ path: ".env.local", quiet: true });

const REVISAR = "(Transcripción de Claude hecha sobre la foto; falta que una persona la revise. [?] = dudoso; […] = no se lee.)";

const TEXTOS: [prefijo: string, texto: string][] = [
  [
    "501bf720",
    [
      "Clasificación: Nacimiento (inscripción del Registro Civil).",
      "Resumen: Inscripción nº 360, hecha el 25 de mayo de 1891 en Curicó: María del Carmen Ruz Martínez nació en Romeral el 16 de mayo de 1891 a las ocho de la noche. Hija de Juan de Dios Ruz, talabartero, y María Martínez de Ruz. La inscribió su padre, de 42 años.",
      "Transcripción:\nPáj. 121. 1891. Rejistro de NACIMIENTOS en la Circunscripcion de Curicó, num. uno de Curicó, Libro Nº 1.\nN.º de la inscripcion: 360.\nFecha de la inscripcion: Mayo veinticinco de mil ochocientos noventa i uno.\nNombre: Ruz i Martinez Maria del Carmen. Sexo: Femenino.\nFecha i lugar del nacimiento: Mayo diezisseis [dieciséis] de mil ochocientos noventa i uno, a las ocho de la noche. Lugar: Romeral.\nPadre: Juan de Dios Ruz. Nac. Chileno. Prof. Talabartero. Domicilio: Romeral.\nMadre: Maria Martinez de Ruz. Nac. Chilena. Prof. Labores del sexo. Domicilio: El espresado.\nCompareciente: [firma] Juan de Dios Ruz, padre. Edad: Cuarenta i dos años. Prof. Talabartero. Dom. El indicado.\nComprobacion de la identidad: El compareciente es conocido del Oficial Civil.\nFirma del Oficial Civil: […] Rodriguez [?], oficial civil suplente.",
      "Notas: En «noventa» el escribiente corrigió el «ochenta» impreso. El bautismo está anotado el 5 de mayo de 1891, antes de la fecha de nacimiento que declara esta inscripción: las dos no pueden estar bien.",
      REVISAR,
    ].join("\n\n"),
  ],
  [
    "77877099",
    [
      "Clasificación: Matrimonio (inscripción del Registro Civil).",
      "Resumen: El 19 de agosto de 1890 se casaron Juan de Dios Ruz Ibarra (41 años, monturero, en Romeral desde hacía ocho años), hijo de Fermín Ruz y Juana Ibarra, y María Martínez Ruz (26 años, de Romeral), hija de Juan Martínez y Francisca Ruz. Ella no sabía firmar.",
      "Transcripción:\nNº 108. Agosto diezinueve de mil ochocientos noventa, a las doce i media de la tarde, en la oficina.\nDel marido: Ruz é Ibarra Juan de Dios. Nacionalidad: Chileno. Edad: Cuarenta i un años. Estado: Soltero. Residencia: Romeral desde ocho años. Padres: Fermin Ruz i Juana Ibarra. Profesion: Monturero.\nDe la mujer: Martinez i Ruz Maria. Nacionalidad: Chilena. Edad: Veintiseis años. Estado: Soltera. Residencia: Romeral. Padres: Juan Martinez i Francisca Ruz. Profesion: Labores del sexo.\nEste matrimonio se ha celebrado entre nosotros: [firma] Juan de Dios Ruz. Maria Martinez: no sabe firmar.\nEn presencia de nosotros, testigos: [firma] José del C. Lopez. [firma] José Hernandez.\nY ante mí: [firma] Rafael Silva M.",
      "Notas: En el recorte no se ve el nombre de la circunscripción. José del C. López se llama igual que el padrino del bautismo de su hija María del Carmen.",
      REVISAR,
    ].join("\n\n"),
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
