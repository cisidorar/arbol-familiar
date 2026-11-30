/**
 * Transcripciones de las nueve actas subidas el 30 nov 2026 (línea de Luis Humberto Balcázar, y las de Manuel Jesús
 * Zamora y Rosa Elvira Canelo). Solo escribe media.transcription, y solo si está vacía. No cambia títulos ni fichas.
 * Lectura de Claude sobre la foto: falta que una persona la revise.
 *
 *   npx tsx scripts/cargar-transcripciones-30-nov-tarde.ts            (prueba: hace todo y lo deshace)
 *   npx tsx scripts/cargar-transcripciones-30-nov-tarde.ts --apply    (escribe)
 */
import pg from "pg";
import { config } from "dotenv";
config({ path: ".env.local", quiet: true });

const REVISAR = "(Transcripción de Claude hecha sobre la foto; falta que una persona la revise. [?] = dudoso; […] = no se lee.)";

const TEXTOS: [prefijo: string, texto: string][] = [
  [
    "cc4848d6",
    ["Clasificación: Matrimonio (inscripción del Registro Civil).\n\nResumen: El 19 de febrero de 1902 se casaron ante el oficial civil Juan Balcázar (30 años, empleado) y Clorinda González (23 años), hijos de Isidoro Balcázar y Pabla Araya, y de Francisco González y Carlota Quintero. Vivían en El Escorial.\n\nTranscripción:\nN.º 22.\nFebrero diez y nueve de mil novecientos dos, a las doce y media. Lugar: esta oficina.\nDel marido: Balcasa [?] Juan. Nacionalidad: Chileno. Edad: treinta años. Profesion: Empleado. Estado anterior: soltero.\nDe la mujer: Clorinda Gonzalez. Nacionalidad: Chilena. Edad: veinte y tres años. Profesion: ninguna. Estado anterior: soltera.\nPadres del marido: Ysidoro [?] Balcasa [?] i Pabla Araya. Residencia: Escorial de Chada [?].\nPadres de la mujer: Francisco Gonzalez i Carlota Quintero [?]. Residencia: Escorial […].\nTestigos del matrimonio: Francisco […] i Conrado Pérez [?].\n[Firmas; oficial civil Teodoro [?] Rojas [?]]\n\nNotas: La tinta está muy tenue: varias palabras se leen con dificultad.", REVISAR].join("\n\n"),
  ],
  [
    "6fd4ae96",
    ["Clasificación: Matrimonio (inscripción del Registro Civil).\n\nResumen: Esta foto no es una inscripción de nacimiento: es la página del matrimonio civil de 1902. El 19 de febrero de 1902 se casaron ante el oficial civil Juan Balcázar (30 años, empleado) y Clorinda González (23 años), hijos de Isidoro Balcázar y Pabla Araya, y de Francisco González y Carlota Quintero. Vivían en El Escorial.\n\nTranscripción:\nN.º 22.\nFebrero diez y nueve de mil novecientos dos, a las doce y media. Lugar: esta oficina.\nDel marido: Balcasa [?] Juan. Nacionalidad: Chileno. Edad: treinta años. Profesion: Empleado. Estado anterior: soltero.\nDe la mujer: Clorinda Gonzalez. Nacionalidad: Chilena. Edad: veinte y tres años. Profesion: ninguna. Estado anterior: soltera.\nPadres del marido: Ysidoro [?] Balcasa [?] i Pabla Araya. Residencia: Escorial de Chada [?].\nPadres de la mujer: Francisco Gonzalez i Carlota Quintero [?]. Residencia: Escorial […].\nTestigos del matrimonio: Francisco […] i Conrado Pérez [?].\n[Firmas; oficial civil Teodoro [?] Rojas [?]]\n\nNotas: El título de la foto dice «nacimiento de Juan, 1868». Lo que se ve es el matrimonio de 1902, del que se calculó su año de nacimiento. La tinta está muy tenue: varias palabras se leen con dificultad.", REVISAR].join("\n\n"),
  ],
  [
    "2a1ad78b",
    ["Clasificación: Matrimonio (inscripción del Registro Civil).\n\nResumen: Esta foto no es una inscripción de nacimiento: es la página del matrimonio civil de 1902. El 19 de febrero de 1902 se casaron ante el oficial civil Juan Balcázar (30 años, empleado) y Clorinda González (23 años), hijos de Isidoro Balcázar y Pabla Araya, y de Francisco González y Carlota Quintero. Vivían en El Escorial.\n\nTranscripción:\nPáj. 5. Rejistro de MATRIMONIOS en la Circunscripcion de Paine, Núm. dos del Departamento de Maipo.\nN.º 22.\nFebrero diez y nueve de mil novecientos dos, a las doce y media. Lugar: esta oficina.\nDel marido: Balcasa [?] Juan. Nacionalidad: Chileno. Edad: treinta años. Profesion: Empleado. Estado anterior: soltero.\nDe la mujer: Clorinda Gonzalez. Nacionalidad: Chilena. Edad: veinte y tres años. Profesion: ninguna. Estado anterior: soltera.\nPadres del marido: Ysidoro [?] Balcasa [?] i Pabla Araya. Residencia: Escorial de Chada [?].\nPadres de la mujer: Francisco Gonzalez i Carlota Quintero [?]. Residencia: Escorial […].\nTestigos del matrimonio: Francisco […] i Conrado Pérez [?].\n[Firmas; oficial civil Teodoro [?] Rojas [?]]\n\nNotas: El título de la foto dice «nacimiento de Clorinda, 1879». Lo que se ve es el matrimonio de 1902. Es la copia más completa de esa página; arriba está el matrimonio n.º 21, de otras personas. La tinta está muy tenue: varias palabras se leen con dificultad.", REVISAR].join("\n\n"),
  ],
  [
    "bed6963e",
    ["Clasificación: Defunción (inscripción del Registro Civil).\n\nResumen: Juan Balcázar Araya, de 45 años, natural de Buin, agricultor, casado con Clorinda González e hijo de Isidro Balcázar y Pabla Araya, murió de neumonía el 27 de agosto de 1913 a las cuatro y media de la tarde, en Santiago. Su domicilio era Eleuterio Ramírez 764.\n\nTranscripción:\nN.º 3023. Agosto veintinueve de mil novecientos trece.\nNombre: Balcazar Araya Juan. Sexo: masculino. Nacionalidad: chilena. Natural de Buin. Edad: cuarenta i cinco años. Profesion: agricultor. Estado: casado con Clorinda Gonzalez. Domicilio: Eleuterio Ramirez setecientos sesenta i cuatro.\nNombre de sus padres: padre, Isidro Balcazar; madre, Pabla Araya.\nFecha: Agosto veintisiete de mil novecientos trece, a las cuatro i media de la tarde. Lugar: indicado. Causas: neumonia. Cementerio: Jeneral.\nCompareciente: Vicente […]. Edad: veintisiete [?] años. Profesion: empleado. Domicilio: Merced […] doce [?]. Comprobó la defuncion con documento setecientos sesenta i ocho [?].\n\nNotas: Hay palabras tachadas y corregidas en la edad y la profesión. «Lugar: indicado» parece referirse al domicilio anotado antes; otra ficha dice Hospital Moneda.", REVISAR].join("\n\n"),
  ],
  [
    "98ff7b56",
    ["Clasificación: Defunción (inscripción del Registro Civil).\n\nResumen: Clorinda González Quinteros, de 30 años, natural de Maipo, viuda de Juan Balcázar e hija de Francisco González y Carlota Quinteros, murió de pulmonía en Culitrín el 22 de marzo de 1915 a las tres de la tarde. Fue sepultada en el cementerio parroquial de Buin.\n\nTranscripción:\nPáj. 32. Rejistro de DEFUNCIONES en la Circunscripcion de Paine, núm. cuatro del departamento de Maipo.\nN.º 13. Marzo veintitres [?] de mil novecientos quince.\nNombre: Gonzalez i Quinteros Clorinda. Sexo: femenino. Nacionalidad: chilena. Natural de Maipo. Edad: treinta años. Profesion: ninguna. Estado: viuda de Juan Balcazar. Domicilio: Culitrin.\nNombre de sus padres: Francisco Gonzalez i Carlota Quinteros.\nFecha: Marzo veintidos [?] de mil novecientos quince, a las tres de la tarde. Lugar: Culitrin. Causas: Pulmonia. Cementerio: Parroquial de Buin.\nCompareciente: Isaias [?] Gonzalez. Edad: veintisiete años. Profesion: empleado. Domicilio: Alto de Jahuel. Testigos de su identidad: Jesus Morales i Juan Bautista Sanchez [?].\nEl compareciente i testigos no firmaron por no saber.\n\nNotas: La foto está oscura y la tinta es muy tenue; se leyó sobre un recorte aclarado. En las mismas páginas hay inscripciones de otras personas, que no se transcribieron.", REVISAR].join("\n\n"),
  ],
  [
    "0c182fe3",
    ["Clasificación: Nacimiento (inscripción del Registro Civil).\n\nResumen: Luis Humberto Erasmo Balcázar González nació en Culitrín el 16 de diciembre de 1913 a las doce del día, hijo de Juan Balcázar y Clorinda González. Lo inscribió el 6 de enero de 1914 Manuel Jesús Quinteros, que estuvo presente en el nacimiento.\n\nTranscripción:\nPáj. 5. 1914. Rejistro de NACIMIENTOS en la Circunscripcion de Paine, núm. cuatro del departamento de Maipo.\nN.º 9. Seis de Enero de mil novecientos catorce.\nNombre: Balcázar Gonzalez Luis Humberto Erasmo. Sexo: Hombre. Fecha: Diezisiseis de diciembre de mil novecientos trece, a las doce del día. Lugar: Culitrin.\nPadre: Juan Balcázar. Nacionalidad: Chileno. Profesion: Empleado. Domicilio: Culitrin.\nMadre: Clorinda Gonzalez de Balcázar. Nacionalidad: Chilena. Profesion: Ninguna. Domicilio: El del marido.\nCompareciente: Manuel Jesus Quinteros. Edad: Veintinueve años. Profesion: Comerciante. Domicilio: Paine.\nObservaciones: El compareciente no firmó por no saber. Estuvo presente al nacimiento.\n\nNotas: La inscripción no dice que el padre hubiera muerto; su acta de defunción es del 27 de agosto de 1913. En la misma página, el n.º 8 es de uno de los mellizos de Manuel Jesús Quinteros, que no se transcribió.", REVISAR].join("\n\n"),
  ],
  [
    "3410e2dd",
    ["Clasificación: Defunción (inscripción del Registro Civil).\n\nResumen: Isidoro Balcázar Bravo, casado con Pabla Araya e hijo de Gregorio Balcázar y Dominga Bravo, murió de cólico en El Escorial el 24 de octubre de 1900. El acta le da 90 años. Avisó Juan Balcázar, de 28 años, que firmó.\n\nTranscripción:\nPáj. 47. 1900. Rejistro de DEFUNCIONES en la Circunscripcion de Buin, núm. único [?] del Departamento de Maipo.\nN.º 692. Veinticinco de Octubre de mil novecientos.\nNombre: Balcazar Bravo Isidoro. Sexo: Hombre. Nacionalidad: Chileno. Edad: Noventa años. Profesion: Ninguna. Estado: Casado con Pabla Araya. Domicilio: Escorial.\nNombre de sus padres: padre, Gregorio Balcazar; madre, Dominga Bravo.\nFecha: Veinticuatro de Octubre de mil novecientos, a las cuatro de la tarde. Lugar: Escorial. Causas: Cólico. Cementerio: Parroquial de Buin.\nCompareciente: Juan Balcazar. Edad: Veintiocho años. Profesion: Empleado. Domicilio: Escorial. Comprobó la defuncion: Documento número cuatrocientos noventa i cinco [?].\nNo hai observaciones. [Firma] Juan Balcazar.\nOficial civil: Nicanor […].\n\nNotas: La edad de 90 años no calza con otros documentos, que apuntan a que nació hacia 1829. Por el nombre, la edad y el domicilio, quien firma sería el hijo, Juan Balcázar Araya.", REVISAR].join("\n\n"),
  ],
  [
    "dca12a71",
    ["Clasificación: Nacimiento (inscripción del Registro Civil).\n\nResumen: Manuel Jesús Zamora Galdames nació el 1 de julio de 1888 a las siete de la mañana en la subdelegación décima, inscrito en San Esteban. Hijo de Daniel Zamora, gañán, y Natividad Galdames, hilandera. Lo inscribió su padre.\n\nTranscripción:\nPáj. 79. 1888. Rejistro de NACIMIENTOS en la Circunscripcion de San Esteban, núm. dos de San Felipe.\nN.º 234. Veintinueve de julio de mil ochocientos ochenta i ocho.\nNombre: Zamora Galdames [?] Manuel Jesús. Sexo: Masculino. Fecha: Primero de julio de mil ochocientos ochenta i ocho, a las siete de la mañana. Lugar: subdelegacion décima.\nPadre: Daniel Zamora. Nac. chileno. Prof. gañan. Domicilio: subdelegacion décima.\nMadre: Natividad Galdames de Zamora. Nac. chilena. Prof. hilandera. Domicilio: el del padre.\nCompareciente: Daniel Zamora, padre, que no sabe firmar. Edad: veinticinco años. Prof. gañan. Dom. el espresado.\nEl compareciente es conocido del oficial.\n\nNotas: En la ficha el segundo apellido está escrito «Galdamez».", REVISAR].join("\n\n"),
  ],
  [
    "f582b489",
    ["Clasificación: Nacimiento (inscripción del Registro Civil).\n\nResumen: Rosa Elvira Canelo nació el 2 de marzo de 1896 a las seis de la mañana. La inscribió el 22 de marzo su padre, José Canelo, hojalatero de 50 años, que pidió que se anotara su nombre. No se declaró el nombre de la madre.\n\nTranscripción:\nPáj. 51. Rejistro de NACIMIENTOS.\nN.º 100. Veintidós de Marzo de mil ochocientos noventa i seis.\nNombre: Canelo Rosa Elvira. Sexo: femenino. Fecha: dos de marzo de mil ochocientos noventa i seis, a las seis de la mañana. Lugar: Quillota uno.\nPadre: José Canelo. Nacionalidad: Chileno. Profesion: hojalatero. Domicilio: lugar citado.\nMadre: No se declara.\nCompareciente: José Canelo, padre. Edad: cincuenta años. Profesion: indicada. Domicilio: espresado. Conocido del oficial.\nObservaciones: El padre pidió se consignase su nombre. No sabe firmar. [Firma del oficial civil]\n\nNotas: El sello es de la Municipalidad de Valparaíso. La ficha anota su nacimiento el 17 de febrero de 1896; esta acta dice 2 de marzo.", REVISAR].join("\n\n"),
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
