/**
 * Transcripciones de las fotos de actas que faltaban (29 nov 2026). Solo escribe media.transcription: no toca
 * fichas, hechos, títulos ni a qué persona está ligada cada foto. Cada texto lleva clasificación, resumen,
 * transcripción y notas. Las que tienen palabras dudosas empiezan con "Lectura parcial" y siguen en Pendientes.
 * Lectura hecha por Claude sobre la foto: falta que una persona la revise.
 *
 *   npx tsx scripts/cargar-transcripciones-29-nov.ts            (prueba: hace todo y lo deshace)
 *   npx tsx scripts/cargar-transcripciones-29-nov.ts --apply    (escribe; guarda antes lo que había)
 */
import pg from "pg";
import { config } from "dotenv";
import { writeFileSync } from "node:fs";
config({ path: ".env.local", quiet: true });

const REVISAR = "(Transcripción de Claude hecha sobre la foto; falta que una persona la revise. [?] = dudoso; […] = no se lee.)";

function ficha(o: { parcial?: boolean; clase: string; resumen: string; texto: string; notas?: string }) {
  return [
    `${o.parcial ? "Lectura parcial. " : ""}Clasificación: ${o.clase}`,
    `Resumen: ${o.resumen}`,
    `Transcripción:\n${o.texto}`,
    ...(o.notas ? [`Notas: ${o.notas}`] : []),
    REVISAR,
  ].join("\n\n");
}

const isidora1888 = (nota: string) =>
  ficha({
    clase: "Sepultura (partida parroquial de entierro).",
    resumen:
      "Isidora Valencia fue sepultada el 23 de febrero de 1888 en el cementerio parroquial de Viña del Mar. Murió el día anterior, de 30 años, casada con José Dolores Canelo.",
    texto:
      "[Margen] Isidora Valencia.\nEn este curato de Nuestra Señora de Dolores, a veintitres de Febrero de mil ochocientos ochenta i ocho, se dió sepultura con rito menor en el cementerio parroquial de Viña del Mar al cadáver de Isidora Valencia, fallecida ayer, casada con José Dolores Canelo, de treinta años de edad, natural de Viña del Mar. Recibió los sacramentos de la Penitencia, Eucaristía i Estrema Uncion, i no testó por carecer de qué disponer, de que doi fe.\nEliseo Lisboa, Cura i Vicario.",
    notas: `Libro de entierros, pp. 618-619. ${nota}`,
  });

const panquehue = (toma: string) =>
  ficha({
    clase: "Bautizo (partida parroquial).",
    resumen:
      "El 23 de junio de 1912 se bautizó en Panquehue a María Elena Muñoz, de tres meses, hija legítima de Roberto Muñoz y Elvira Canelo. Padrinos: Lorenzo Guadalupe y Gregoria Zamora.",
    texto:
      "[Margen] Muñoz, María Elena.\nEn esta Iglesia parroquial de San Maximiano de Panquehue a veinte y tres dias de Junio de mil novecientos doce, yo el cura bauticé, puse óleo y Crisma a Maria Elena de tres meses nacida, hija legitima de Roberto Muñoz y Elvira Canelo, feligreses de esta parroquia, siendo padrinos Lorenzo Guadalupe y Gregoria Zamora de que doy fe.\nHrisóstomo Gavirati.",
    notas: `Pp. 795-796. ${toma} La partida no dice que Elvira Canelo sea Rosa Elvira: eso sigue por confirmar.`,
  });

export const TEXTOS: Record<string, string> = {
  // Isidora Valencia: dos fichas
  "isidora-1888": isidora1888("OJO: esta foto está en la ficha de Isidora Valencia y corresponde a ella."),
  "pabla-ficha-con-isidora": isidora1888(
    "OJO: esta foto está en la ficha de Pabla Araya, pero es el entierro de Isidora Valencia; en estas páginas no aparece Pabla.",
  ),
  "pabla-1909": ficha({
    parcial: true,
    clase: "Defunción (inscripción del Registro Civil).",
    resumen:
      "Pabla Araya Muñoz murió el 22 de agosto de 1909, de 80 años, viuda de Isidoro Balcázar. Causa: ataque al corazón. Cementerio: Buin. Inscripción nº 148, circunscripción de Paine.",
    texto:
      "Rejistro de DEFUNCIONES en la Circunscripcion de Paine, núm. dos del departamento de Maipo. Páj. 75. Nº 148.\nFecha de la inscripción: Agosto veinte y dos de mil novecientos nueve.\nNombre: Araya Muñoz Pabla. Sexo: mujer. Nacionalidad: Chilena. Edad: ochenta años. Profesión: ninguna. Estado: viuda de Isidro [?] Balcazar. Domicilio: Escorial [?].\nPadres: Belisario Araya [?] y Pabla Muñoz.\nFecha de la defunción: Agosto veinte y dos de mil novecientos nueve, a las nueve de la mañana. Lugar: Escorial [?]. Causa: Ataque al corazon. Cementerio: Buin.\nCompareciente: Gumercindo Balcazar, veinte y tres años, gañan, domicilio Escorial [?]. Comprobó la defunción: documento número cincuenta y tres.\nObservaciones: No firmó por no saber. [Firma del oficial]",
    notas:
      "OJO: esta foto está en la ficha de Isidora Valencia, pero es la defunción de Pabla Araya. Aquí figuran como padres Belisario Araya y Pabla Muñoz; el matrimonio de 1849 la da como hija natural de Anastacia Araya. Hay que revisarlo.",
  }),
  "canelo-libro1": ficha({
    clase: "Registro de cementerio (libro de sepultaciones).",
    resumen:
      "Página de julio y agosto con dos personas de apellido Canelo: Eduardo de la Cruz Canelo (77 años) y Luzmira Canelo Sánchez (77 años). No aparece José Dolores Canelo.",
    texto:
      "Solo las filas Canelo (columnas: fecha | nombre | edad | sexo | ubicación | inscripción | circunscripción | causa).\nAGOSTO.\n6 | Canelo, Eduardo de la Cruz | 77a. | M | corr. 10 sep. 6 Ctel. 37 Adulto | 590 E1 | Viña | Paro cardiorespiratorio. [Anotación] S/C. 6424-19-VII-85. Se traslado al nicho Nº 584 Ctel. 7º Sur.\n31 | Canelo Sanchez, Luzmira | 77a. | F. | corr. 12 sep. 7 Ctel. 37 Adulto | 560 | Viña | Arteriosclerosis cerebral. [Anotación] s/c. 6402-16-VII-85. Pasó al nicho reducción perpetuo Nº 6 Gpo. «I» Oriente.",
    notas: "En la foto no se ve el año ni el nombre del cementerio. No se transcribieron las demás filas. No se sabe qué parentesco tienen con la familia.",
  }),
  "canelo-libro2": ficha({
    clase: "Registro de cementerio (libro de sepultaciones).",
    resumen: "María Canelo Canelo, de 65 años, en el nicho perpetuo 675 del Cementerio Santa Inés de Viña del Mar. No aparece José Dolores Canelo.",
    texto:
      "Corporacion Municipal Viña del Mar para el Desarrollo Social. Cementerio Santa Ines. Nº 24 B.\nSolo la fila Canelo:\n14 | Canelo Canelo, María | 65a. | F. | Nicho Perp. Nº 675 ctel. 9º D Sur | 115 | Serena | Acc. Vasc. Encefálico | 8373.",
    notas:
      "La fila está antes del título «JULIO»; el mes y el año no se leen junto a ella (otra anotación de la página menciona 1973). No se sabe qué parentesco tiene con la familia.",
  }),
  "figueroa-1915": ficha({
    clase: "Bautizo (partida parroquial). No es una defunción.",
    resumen:
      "El 10 de mayo de 1915 se bautizó en Viña del Mar a María América Figueroa Montesino, nacida el 20 de diciembre de 1914, hija legítima de Ismael Figueroa y Petronila Montesino. No menciona a José Dolores Canelo.",
    texto:
      "[Margen] Figueroa Montesino, Maria America.\nEn la Iglesia Parroquial de Nuestra Señora de los Dolores de Viña del Mar, á diez de Mayo de mil novecientos quince, mi teniente Cura, presbitero Don Deogracias López, bautizó, puso Oleo y Crisma á Maria America nacida el veinte de Diciembre del pasado año, hija legitima de Ismaél Figueróa y de Petronila Montesino, feligreses de esta parroquia; fueron padrinos Rubén Cañas y Griselda Vergara: de que doy fe.\nJulio Rafael Labbé, Cura y Vicario.",
    notas:
      "P. 570. El título de la foto habla de la defunción de José Dolores, pero la página es de bautizos. Puede interesar como rastro de Petronila Montesino después de 1906; falta confirmar que sea la misma persona.",
  }),
  "juan-permiso": ficha({
    clase: "Sepultura (orden del cementerio y pase del Registro Civil).",
    resumen:
      "Juan Balcázar Araya, de 45 años, casado, natural de Buin, murió de neumonía en E. Ramírez 764, Santiago. El 28 de agosto de 1913 se ordenó ponerlo en un nicho perpetuo del Cementerio Católico Parroquial (D-7, Nº 16).",
    texto:
      "[Papel 1] […]99. D-7 perp. 1º b Nº 16.\nCementerio Católico Parroquial. Santiago, Ag. 28 de 1913. Deposítense en nicho perpétuo del muro de circunvalacion [los restos] de D. Juan Balcazar A. [Firma y timbre de Tesorería] [Pa]gó ciento sesenta pesos.\n\n[Papel 2] (Fecha) 29 [?] de Agosto de 1913. Despues de las 4½ P.M. del dia 28 del actual podrá sepultarse en el Cementerio de Jeneral el cadáver de Juan Balcazar Araya, natural de Buin. Segun la inscripcion núm. 3023 del Rejistro de Defunciones núm. 6, su edad 45 años, su estado casado, i falleció en E. Ramirez 764 por causa de neumonía. [Firma y timbre del Registro Civil de Santiago]",
    notas: "El pase del Registro Civil dice cementerio «Jeneral»; la orden es del Cementerio Católico Parroquial. Debajo asoma otro papel que no se transcribió.",
  }),
  "juan-registro": ficha({
    clase: "Registro de cementerio (libro de sepultaciones).",
    resumen:
      "El libro del Cementerio Católico Parroquial anota a Juan Balcázar A. el 29 de agosto de 1913, en nicho perpetuo fuera de capilla D-7, 1º-16.",
    texto:
      "Cementerio Católico Parroquial. SEPULTACIONES hechas desde […] hasta […]. Folio 54. 1913.\nSolo la fila de Juan:\nAgosto 29 | Balcázar A. Juan | Nichos perpetuos fuera de capilla: D-7, 1º-16.",
    notas: "No se transcribieron las demás filas.",
  }),
  "madriaza-pase": ficha({
    clase: "Sepultura (pase y orden de otra persona).",
    resumen:
      "Los papeles que se ven enteros son de Manuel Madriaza (28 de agosto de 1913). De Juan Balcázar Araya solo asoman unas líneas de su pase. El número de nicho que se ve (D-9 temp. Nº 41) es el de Madriaza, no el de Juan.",
    texto:
      "[Papel 1] Circunscripcion de San Miguel, N.º […] de Santiago. (Fecha) 28 [?] de Agosto de 1913. Despues de las 8½ [?] A.M. del dia de mañana podrá sepultarse en el Cementerio Católico el cadáver de Manuel Madriaza, natural de Curicó. Segun la inscripcion núm. 250 [?] del Rejistro de Defunciones núm. 1 [?], su edad 75 [?] años, su estado casado, i falleció en Eduardo Matte, por causa de Neumonía. [Firma]\n\n[Papel 2, parte visible] …dia 28 del actual podrá sepultarse en el Cementerio de Jeneral el cadáver de Juan Balcazar Araya, natural de Buin. Segun la inscripcion núm. 3023 del Rejistro de Defunciones núm. 6, su edad 45 años, su estado casado […]\n\n[Papel 3] D-9 temp. 1º b Nº 41. Cementerio Católico Parroquial. Santiago, Ag. 28 de 1913. Deposítense en nicho temporal de la Administracion [… m]uro de circunvalacion, por cinco años, los restos de Manuel Madriaza. […] treinta y cinco pesos.",
    notas: "El título de la foto dice «nicho D-7 1°-16», pero ese número no se ve en esta imagen.",
  }),
  "martinez-1885": ficha({
    clase: "Matrimonio (partida parroquial).",
    resumen:
      "El 13 de julio de 1885 se casaron en San José de Curicó Juan Isidro Martínez (hijo de Juan Martínez y Francisca Ruz) y Elena Varas, de Pelarco (hija de Mayoriano Varas y Josefa Sepúlveda). La velación quedó anotada el 5 de octubre.",
    texto:
      "[Margen] Martinez Juan Isidro con Elena Varas. Nº 2955. Curicó 5 de Octubre de 1885. Con esta fecha el cura i Vicario veló a los consortes de la partida del centro, de que doi fé. Diaz.\nEn esta Yglesia parroquial de San José de Curicó, a trece de Julio de mil ochocientos ochenta i cinco, corridas las tres proclamas que dispone el Santo Concilio de Trento i no habiendo resultado impedimento, yo el cura casé segun el órden de Nuestra Santa Madre Yglesia i no velé por ser fuera de la misa a Juan Isidro Martinez, soltero natural i domiciliario de este curato, hijo lejítimo de Juan Martinez i de Francisca Ruz con Elena Varas, soltera natural de Pelarco i domiciliaria de este curato, hija lejítima de Mayoriano Varas i de Josefa Sepúlveda, siendo testigos Evanjelista Nuñez i Silvestra Poblete, de que doi fé.\nJ. Joaquin Diaz.",
    notas: "Libro pp. 790-791. La fecha del matrimonio es el 13 de julio; la nota del margen, de octubre, es de la velación.",
  }),
  "luis-1906": ficha({
    clase: "Sepultura (pase parroquial para el cementerio).",
    resumen:
      "El 14 de agosto de 1906 se dio pase al cementerio parroquial de Viña del Mar para Luis Canelo, muerto el día anterior, de un año y cinco meses, hijo de José Dolores Canelo y Petronila Montecino.",
    texto:
      "[Margen] Canelo Luis.\nEn éste curato de Nuestra Señora de Dolores de Viña del Mar, á catorce de Agosto de mil novecientos seis, se dió pase para el cementerio parroquial al cadaver de Luis Canelo fallecido ayer, de un año y cinco meses de edad, natural de Viña del Mar, hijo de José Dolores Canelo y de Petronila Montecino. No se le hizo oficio; de que doy fé.\nJulio Rafael Labbé, Cura y Vicario.",
    notas: "P. 739.",
  }),
  "rosa-bautizo": ficha({
    clase: "Bautizo (partida parroquial).",
    resumen:
      "El 12 de marzo de 1896 se bautizó en Viña del Mar a Rosa Elvira, de 23 días, hija legítima de José Canelo y Petronila Montesino. Padrinos: Alejandro Arancibia y Petronila Narvaes.",
    texto:
      "[Margen] Rosa Elvira Canelo.\nEn la Iglesia parroquial de Nuestra Señora de Dolores de Viña del Mar, a doce de Marzo de mil ochocientos noventa i seis, yo el Cura bauticé, i puse óleo i crisma a Rosa Elvira de veintitres dias nacida, hija lejítima de José Canelo i de Petronila Montesino, feligreses de esta parroquia. Fueron padrinos Alejandro Arancibia i Petronila Narvaes, de que doi fe.\nEliseo Lisboa, Cura i Vicario.",
    notas: "Libro p. 433.",
  }),
  "panquehue-a": panquehue("Hay dos fotos de esta misma página."),
  "panquehue-b": panquehue("Es otra foto de la misma página."),
  "rosa-nacimiento": ficha({
    clase: "Nacimiento (inscripción del Registro Civil).",
    resumen:
      "Inscripción nº 100, hecha el 22 de marzo de 1896: Rosa Elvira Canelo nació el 2 de marzo a las seis de la mañana. Padre: José Canelo, hojalatero. La madre no se declara.",
    texto:
      "Rejistro de NACIMIENTOS. Páj. 51. Nº 100.\nFecha de la inscripción: Veintidos [de] Marzo de mil ochocientos noventa i seis.\nNombre: Canelo Rosa Elvira. Sexo: femenino. Fecha: dos de Marzo de mil ochocientos noventa i seis, a las seis de la mañana. Lugar: Quillota uno.\nPadre: José Canelo. Nacionalidad: Chileno. Profesion: hojalatero. Domicilio: lugar citado.\nMadre: No se declara.\nCompareciente: José Canelo, padre; edad cincuenta años; profesion indicada; domicilio espresado. Testigos de su identidad: Conocido del oficial.\nObservaciones: El padre pidió se consignase su nombre. No sabe firmar. [Firma del oficial]",
    notas:
      "La fecha de inscripción es el 22 de marzo y la de nacimiento declarada el 2 de marzo. El bautizo del 12 de marzo la da con 23 días (nacida hacia el 17 de febrero): las dos actas no coinciden.",
  }),
  "lopez-1843": ficha({
    parcial: true,
    clase: "Bautizo (partida parroquial; óleo y crisma).",
    resumen:
      "En Tutuquén, en noviembre de 1843, recibió óleo y crisma Juan de Dios López, de un año, hijo legítimo de Fermín López y Juana Ibarra. No está confirmado que sea Juan de Dios Ruz.",
    texto:
      "[Margen] Juan de Dios López.\nEn la de Tutuquen [?] en onze de Nobe. [?] de mil ochocientos cuarenta y tres: Puse Olio y Chrisma á Juan de Dios de un año de edad, legítimo de Fermin Lopez y Juana Ibarra; lo bautisó D. José Mª Orellana [?], y fueron Padrinos José [Ruiz ?] y Rosario Sanchez [?] y de Olio […] Martinez [?] y José Ruiz [?], de q. doy fee.\nJosé de los S. Campos.",
    notas: "P. 43 o la anterior. Letra y fotografía difíciles. Una lectura anterior decía «Teno».",
  }),
};

/** Qué texto va en cada foto (primeros 8 caracteres del contenido de la imagen y a quién está ligada). */
const DESTINO: [string, string, string][] = [
  ["cf1156d6", "Isidora", "isidora-1888"],
  ["cf1156d6", "Pabla", "pabla-ficha-con-isidora"],
  ["4a90057d", "Isidora", "pabla-1909"],
  ["9049693d", "José Dolores", "canelo-libro1"],
  ["fdacad5f", "José Dolores", "canelo-libro2"],
  ["e3f1c3fd", "José Dolores", "figueroa-1915"],
  ["e57f9c96", "Juan Balcazar", "juan-permiso"],
  ["d96c8a45", "Juan Balcazar", "juan-registro"],
  ["9e416a64", "Juan Balcazar", "madriaza-pase"],
  ["16502c02", "Martinez", "martinez-1885"],
  ["9995f8a2", "Luis Canelo", "luis-1906"],
  ["55df6d6a", "Rosa Elvira", "rosa-bautizo"],
  ["039f838b", "Rosa Elvira", "panquehue-a"],
  ["1414fb39", "Rosa Elvira", "panquehue-b"],
  ["5f4e1888", "Rosa Elvira", "rosa-nacimiento"],
  ["779aeefc", "Juana Ibarra", "lopez-1843"],
];

async function main() {
  const apply = process.argv.includes("--apply");
  const url = (process.env.DATABASE_URL || process.env.SUPABASE_DATABASE_URL)!;
  const c = new pg.Client({ connectionString: url, ssl: /localhost|127\.0\.0\.1/.test(url) ? false : { rejectUnauthorized: false } });
  await c.connect();
  try {
    await c.query("begin");
    const antes: { id: string; title: string; transcription: string | null }[] = [];
    for (const [hash, quien, clave] of DESTINO) {
      const { rows } = await c.query(
        `select m.id, m.title, m.transcription from media m join media_files f on f.media_id = m.id
          where left(md5(f.data), 8) = $1
            and exists (select 1 from media_links l join person_names n on n.person_id = l.person_id and n.is_primary
                         where l.media_id = m.id and n.display_name like '%' || $2 || '%')`,
        [hash, quien],
      );
      if (rows.length !== 1) throw new Error(`${clave}: esperaba 1 foto y hay ${rows.length}`);
      const m = rows[0];
      // Nunca se pisa una transcripción completa que haya hecho otra persona.
      if (m.transcription && !m.transcription.startsWith("Lectura parcial")) throw new Error(`${clave}: ya tiene transcripción completa`);
      antes.push(m);
      await c.query(`update media set transcription = $2 where id = $1`, [m.id, TEXTOS[clave]]);
      console.log(clave.padEnd(24), String(TEXTOS[clave].length).padStart(5), "car. |", m.title.slice(0, 70));
    }
    if (apply) {
      const copia = process.env.COPIA ?? "transcripciones-antes.json";
      writeFileSync(copia, JSON.stringify(antes, null, 1));
      await c.query("commit");
      console.log(`\nGuardadas ${antes.length}. Lo que había antes quedó en ${copia}`);
    } else {
      await c.query("rollback");
      console.log(`\nPrueba correcta: ${antes.length} fotos. No se guardó nada.`);
    }
  } catch (e) {
    await c.query("rollback");
    throw e;
  } finally {
    await c.end();
  }
}
main();
