/**
 * Transcripciones de las dos actas de la línea de Luis Humberto subidas después (defunciones de Clorinda, 1915, y
 * de Pabla, 1909). Solo escribe media.transcription, y solo si está vacía. Lectura de Claude sobre la foto.
 *
 *   npx tsx scripts/cargar-transcripciones-30-nov-noche.ts            (prueba: hace todo y lo deshace)
 *   npx tsx scripts/cargar-transcripciones-30-nov-noche.ts --apply    (escribe)
 */
import pg from "pg";
import { config } from "dotenv";
config({ path: ".env.local", quiet: true });

const REVISAR = "(Transcripción de Claude hecha sobre la foto; falta que una persona la revise. [?] = dudoso; […] = no se lee.)";

const TEXTOS: [prefijo: string, texto: string][] = [
  [
    "9e5278f0",
    ["Clasificación: Defunción (inscripción del Registro Civil).\n\nResumen: Clorinda González Quinteros, de 30 años, natural de Maipo, viuda de Juan Balcázar e hija de Francisco González y Carlota Quinteros, murió de pulmonía en Culitrín el 22 de marzo de 1915 a las tres de la tarde. Fue sepultada en el cementerio parroquial de Buin.\n\nTranscripción:\nPáj. 32. 1915. Rejistro de DEFUNCIONES en la Circunscripcion de Paine, núm. cuatro del departamento de Maipo.\nN.º 63 [?]. Marzo veintitres de mil novecientos quince.\nNombre: Gonzalez i Quinteros Clorinda. Sexo: femenino. Nacionalidad: Chilena. Natural de Maipo. Edad: treinta años. Profesion: ninguna. Estado: viuda de Juan Balcazar. Domicilio: Culitrin.\nNombre de sus padres: padre, Francisco Gonzalez; madre, Carlota Quinteros.\nFecha: Marzo veintidos de mil novecientos quince, a las tres de la tarde. Lugar: Culitrin. Causas: Pulmonia. Cementerio: Parroquial de Buin.\nCompareciente: Osaias [?] Gonzalez. Edad: veintisiete años. Profesion: empleado. Domicilio: Alto de Jahuel. Testigos de su identidad: Jesus Morales, Juan Bautista Sanchez [?]. Comprobó la defuncion con los mismos de la identidad.\nEl compareciente i testigos no firmaron por no saber. [Firma del oficial civil]\n\nNotas: La inscripción de arriba es de otra persona y no se transcribió. Un hermano de Clorinda se llamaba Isaías: puede ser quien avisó.", REVISAR].join("\n\n"),
  ],
  [
    "f00d3da3",
    ["Clasificación: Defunción (inscripción del Registro Civil).\n\nResumen: Pabla Araya Zúñiga, de 80 años, viuda de Isidoro Balcázar, murió de un ataque al corazón en El Escorial el 22 de agosto de 1909 a las nueve de la mañana. El acta nombra como sus padres a Belisario Araya y Pabla Zúñiga.\n\nTranscripción:\nPáj. 75. Rejistro de DEFUNCIONES en la Circunscripcion de Paine, núm. dos del departamento de Maipo.\nN.º 148 [?]. Agosto veinte y dos de mil novecientos nueve.\nNombre: Araya Zuñiga Pabla. Sexo: mujer. Nacionalidad: Chileno. Edad: ochenta años. Profesion: ninguna. Estado: viuda de Isidro Balcazar. Domicilio: Escorial.\nNombre de sus padres: padre, Belisario Araya; madre, Pabla Zuñiga.\nFecha: Agosto veinte y dos de mil novecientos nueve, a las nueve de la mañana. Lugar: Escorial. Causas: Ataque al corazon. Cementerio: Buin.\nCompareciente: Gumercindo Balcazar. Edad: veinte y tres años. Profesion: gañan. Domicilio: Escorial. Comprobó la defuncion: documento número cincuenta y tres [?].\nNo firmó por no saber. [Firma del oficial civil]\n\nNotas: En 1849, al casarse, el libro de la parroquia de Maipú la anotó como hija natural de Anastacia Araya: las dos actas no coinciden. El acta anota el cementerio de Buin; la ficha dice cementerio de Paine. La inscripción de abajo es de otra persona y no se transcribió.", REVISAR].join("\n\n"),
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
