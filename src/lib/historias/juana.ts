// "La historia de Juana", contada desde ella hacia atrás. Los textos se escriben y revisan a mano: cada frase de la
// familia dice de dónde viene (su respaldo) y cada dato de época lleva su fuente. No se generan solos: si se corrige
// un dato en una ficha, hay que revisar también su capítulo.
// Las zonas de las actas y del mapa se marcaron a mano sobre cada imagen, en fracciones de su ancho y alto.

import { FOTO_TORTA } from "./fotos";
import type { Capitulo, Historia } from "./tipos";

const PERSONAS = {
  juana: "f535adb6-1ee0-44df-974a-fe52edd33a93",
  mariaDelCarmen: "d0b98935-40a5-4237-8b52-5a544a0f7960",
  juanDeDios: "39fe1013-9ac3-44c7-8c41-e1906e3d8fef",
  juanaIbarra: "1ba5ca53-47ab-45dc-bdea-8bff2b5a9c86",
};

const juana = { id: PERSONAS.juana, nombre: "Juana" };

/** De lo más reciente a lo más antiguo: así se lee. */
const CAPITULOS: Capitulo[] = [
  {
    anio: "2008",
    titulo: "Una vida de casi un siglo",
    persona: juana,
    relato: [
      { texto: "Juana del Carmen Barroso Ruz murió en Santiago el 3 de enero de 2008. Tenía 97 años.", respaldo: "sin-fuente" },
      { texto: "En el árbol figura sepultada en el Cementerio Parque Santiago.", respaldo: "sin-fuente" },
      { texto: "Había nacido muy lejos de ahí, en el campo, cerca de Curicó. Para saber de dónde venía, vamos hacia atrás." },
    ],
  },
  {
    anio: "1936",
    titulo: "Juana se casa en Santiago",
    persona: juana,
    otra: "luis-humberto",
    relato: [
      { texto: "El 7 de marzo de 1936, a las diez y media, Juana se casó en la circunscripción Portales, en Santiago, con Luis Humberto Erasmo Balcázar González. Ella tenía 25 años y él, 22.", respaldo: "acta" },
      { texto: "Él venía de otra rama: había nacido en Culitrín, Paine, en 1913." },
      { texto: "Juana no era la primera de su familia en la ciudad. En 1927, su tía Ana Luisa declaró que vivía en Santiago, en la parroquia de Santa Ana, desde hacía seis meses. El archivo todavía no tiene la foto ni el enlace de esa declaración.", respaldo: "confirmar" },
    ],
    contexto: [
      {
        texto: "El 1 de diciembre de 1928, cuando Juana tenía 18 años, un fuerte terremoto destruyó casi toda la ciudad de Talca. No sabemos dónde vivía ella entonces.",
        fuentes: [{ nombre: "Terremoto de Talca, Memoria Chilena", url: "https://www.memoriachilena.gob.cl/602/w3-article-97866.html" }],
      },
    ],
  },
  {
    anio: "1910",
    titulo: "Nace Juana en Romeral",
    persona: juana,
    relato: [
      { texto: "Juana nació en Romeral, cerca de Curicó, el 29 de septiembre de 1910. Su nacimiento es la inscripción número 294, de Guaico.", respaldo: "acta" },
      { texto: "Su mamá fue María del Carmen Ruz Martínez, nacida también en Romeral." },
      { texto: "Su papá fue Germán Barroso Bazán. En el árbol figura nacido en Argentina y fallecido en San Juan, sin fechas.", respaldo: "sin-fuente" },
    ],
    mapa: {
      src: "/historias/romeral-1931.jpg",
      imagen: { width: 2200, height: 2456 },
      descripcion: "Mapa «Romeral de Curicó», levantado en 1931: el pueblo, los caminos, los campos, el estero Guaiquillo y el río Teno",
      aviso: "El mapa se levantó en 1931, 21 años después de que naciera Juana: el lugar pudo haber cambiado. No muestra dónde vivía la familia.",
      fuente: {
        nombre: "Instituto Geográfico Militar, Biblioteca Nacional Digital (dominio público)",
        url: "https://www.bibliotecanacionaldigital.gob.cl/bnd/631/w3-article-155099.html",
      },
      detalles: [
        { clave: "pueblo", boton: "El pueblo de Romeral", texto: "Así aparece Romeral en 1931: un grupo de manzanas y casas junto al camino, rodeado de campos.", escrito: "Romeral", zona: { x: 0.745, y: 0.695, w: 0.165, h: 0.105 } },
        { clave: "estero", boton: "El estero y el camino", texto: "Al sur corre el estero Guaiquillo. Desde el pueblo hacia el poniente se ven casas a lo largo del camino.", escrito: "Estero … Guaiquillo", zona: { x: 0.43, y: 0.725, w: 0.5, h: 0.135 } },
        { clave: "rio", boton: "El río Teno", texto: "En la parte norte de la hoja corre el río Teno, ancho y dividido en varios brazos.", escrito: "Río Teno", zona: { x: 0.3, y: 0.13, w: 0.52, h: 0.2 } },
      ],
    },
  },
  {
    anio: "1891",
    titulo: "Nace María del Carmen, la mamá de Juana",
    persona: { id: PERSONAS.mariaDelCarmen, nombre: "María del Carmen" },
    relato: [
      { texto: "Su papá la inscribió en Curicó el 25 de mayo de 1891. La inscripción dice que nació en Romeral el 16 de mayo, a las ocho de la noche.", respaldo: "acta" },
      { texto: "El día exacto sigue en duda: un índice anota su bautizo el 5 de mayo, antes de esa fecha.", respaldo: "confirmar" },
      { texto: "Años después llegó a Santiago y trabajó como cocinera en una casa cerca del Parque Bustamante. No sabemos en qué año.", respaldo: "relato" },
    ],
    acta: {
      fotoId: "501bf720-f75b-40a6-b6a2-ee0dda26f7a7",
      imagen: { width: 2000, height: 575 },
      descripcion: "Inscripción de nacimiento de María del Carmen Ruz Martínez, 1891, escrita a mano",
      detalles: [
        { clave: "nombre", boton: "Su nombre", texto: "Así la inscribieron, con los apellidos de su papá y su mamá.", escrito: "Ruz i Martinez Maria del Carmen", zona: { x: 0.105, y: 0.41, w: 0.108, h: 0.42 } },
        { clave: "fecha", boton: "Cuándo nació", texto: "El 16 de mayo a las ocho de la noche. El escribiente tachó «ochenta» y escribió «noventa» encima.", escrito: "Mayo diezisseis de mil ochocientos noventa i uno, a las ocho de la noche", zona: { x: 0.211, y: 0.41, w: 0.108, h: 0.45 } },
        { clave: "padre", boton: "El oficio de su papá", texto: "Juan de Dios era talabartero: trabajaba el cuero. La familia vivía en Romeral.", escrito: "Juan de Dios Ruz. Chileno. Talabartero. Romeral", zona: { x: 0.318, y: 0.4, w: 0.184, h: 0.27 } },
        { clave: "firma", boton: "La firma de su papá", texto: "Juan de Dios fue en persona a inscribir a su hija y firmó.", escrito: "Juan de Dios Ruz", zona: { x: 0.51, y: 0.42, w: 0.165, h: 0.13 } },
      ],
    },
    contexto: [
      {
        texto: "Ese año Chile estaba en guerra civil. Terminó el 29 de agosto de 1891, cuando el presidente Balmaceda dejó el mando. No sabemos cómo se vivió en Romeral.",
        fuentes: [{ nombre: "La Guerra Civil de 1891, Memoria Chilena", url: "https://www.memoriachilena.gob.cl/602/w3-article-706.html" }],
      },
    ],
  },
  {
    anio: "1890",
    titulo: "Se casan Juan de Dios y María",
    persona: { id: PERSONAS.juanDeDios, nombre: "Juan de Dios" },
    relato: [
      { texto: "El 19 de agosto de 1890, a las doce y media, Juan de Dios Ruz y María Martínez se casaron ante el oficial civil. Los dos vivían en Romeral y él era monturero.", respaldo: "acta" },
      { texto: "Un año después nació su hija María del Carmen, la mamá de Juana. En el árbol tienen cinco hijas." },
    ],
    acta: {
      fotoId: "77877099-0ccf-436e-96cd-838b3a9b64f9",
      imagen: { width: 2000, height: 714 },
      descripcion: "Acta civil del matrimonio de Juan de Dios Ruz y María Martínez, 1890, escrita a mano",
      detalles: [
        { clave: "no-firma", boton: "No sabe firmar", texto: "Donde debía firmar María quedó anotado su nombre y, debajo, que no sabía hacerlo.", escrito: "María Martínez. No sabe firmar.", zona: { x: 0.135, y: 0.68, w: 0.195, h: 0.18 } },
        { clave: "firma", boton: "La firma de Juan de Dios", texto: "Él sí firmó. Esta es su firma en el acta de su matrimonio.", escrito: "Juan de Dios Ruz", zona: { x: 0.135, y: 0.55, w: 0.22, h: 0.13 } },
        { clave: "edades", boton: "Sus edades", texto: "Él declaró 41 años y ella 26. En otros documentos las edades cambian.", escrito: "Cuarenta i un años. Veintiseis años.", zona: { x: 0.43, y: 0.07, w: 0.09, h: 0.41 } },
        { clave: "romeral", boton: "Dónde vivían", texto: "Los dos vivían en Romeral. De él dice, además, que estaba allí desde hacía ocho años.", escrito: "Romeral desde ocho años. Romeral.", zona: { x: 0.57, y: 0.07, w: 0.12, h: 0.33 } },
      ],
    },
    contexto: [
      {
        texto: "En 1884, seis años antes de la boda, se dictaron en Chile la ley de matrimonio civil y la que creó el Registro Civil.",
        fuentes: [
          { nombre: "Ley de matrimonio civil, Memoria Chilena", url: "https://www.memoriachilena.gob.cl/602/w3-article-67820.html" },
          { nombre: "Creación del Registro Civil, Senado", url: "https://www.senado.cl/ciudadania/leyes-con-historia-0/cambios-en-la-administracion-del-estado-se-crea-el-registro-civil" },
        ],
      },
      {
        texto: "En 1890, el mismo año de la boda, el profesor Tomás Guevara publicó una «Historia de Curicó».",
        fuentes: [{ nombre: "Historia de Curicó, Memoria Chilena", url: "https://www.memoriachilena.gob.cl/602/w3-article-647045.html" }],
      },
    ],
  },
  {
    anio: "1847",
    titulo: "El misterio de Juana Ibarra",
    persona: { id: PERSONAS.juanaIbarra, nombre: "Juana Ibarra" },
    relato: [
      { texto: "Cuando se casó, Juan de Dios dijo que sus padres eran Fermín Ruz y Juana Ibarra.", respaldo: "acta" },
      { texto: "Un libro de sepulturas anota que el 23 de febrero de 1847 fue sepultada Juana Ibarra, de 28 años, casada con Fermín Ruz.", respaldo: "acta" },
    ],
    acta: {
      fotoId: "09212491-ee4a-4e88-82d5-0076b7fe4641",
      imagen: { width: 2000, height: 1568 },
      descripcion: "Página del libro de sepulturas de 1847 con la anotación de Juana Ibarra, escrita a mano",
      detalles: [
        { clave: "anotacion", boton: "Su anotación", texto: "Entre las sepulturas de esos días está la de ella.", escrito: "En veinti i tres de Febº de mil ochocientos cuarenta i siete: Sepulté el cadáver de Juana Ibarra…", zona: { x: 0.045, y: 0.32, w: 0.43, h: 0.15 } },
        { clave: "dia", boton: "El día", texto: "La sepultaron el 23 de febrero de 1847.", escrito: "En veinti i tres de Febº de mil ochocientos cuarenta i siete", zona: { x: 0.14, y: 0.322, w: 0.34, h: 0.052 } },
        { clave: "marido", boton: "Su edad y su marido", texto: "Tenía 28 años y estaba casada con Fermín Ruz.", escrito: "…Juana Ibarra, de veinti ocho años de edad, casada con Fermín Ruz", zona: { x: 0.14, y: 0.368, w: 0.34, h: 0.062 } },
      ],
    },
    noCalza: {
      pregunta: "¿Qué no calza?",
      datos: [
        { anio: "1847", texto: "Juana Ibarra es sepultada." },
        { anio: "hacia 1849", texto: "Nace Juan de Dios, según las edades que declaró en 1890 y 1891." },
      ],
      cierre: "Puede que alguna edad esté mal o que sea otra Juana Ibarra. También hay un bautizo de 1843, difícil de leer, de un niño llamado Juan de Dios López, hijo de Juana Ibarra. No sabemos si es él.",
    },
  },
];

export const JUANA: Historia = {
  slug: "juana",
  // Generaciones por encima de Juana (0 = ella): su mamá, el papá de su mamá y la mamá de él.
  parientes: {
    [PERSONAS.juana]: { gen: 0, sexo: "f" },
    [PERSONAS.mariaDelCarmen]: { gen: 1, sexo: "f" },
    [PERSONAS.juanDeDios]: { gen: 2, sexo: "m" },
    [PERSONAS.juanaIbarra]: { gen: 3, sexo: "f" },
  },
  estado: "lista",
  persona: { id: PERSONAS.juana, nombre: "Juana", completo: "Juana del Carmen Barroso Ruz" },
  lugar: "Romeral y Curicó",
  pregunta: "¿De dónde venía Juana?",
  bajada: "La historia de Juana del Carmen Barroso Ruz, contada hacia atrás: desde Santiago hasta Romeral y Curicó, con las actas de su familia.",
  tarjeta: { src: "/historias/fotos/juana-tarjeta.jpg", alt: "Juana, de pelo canoso y abrigo café, sentada en un sillón" },
  capitulos: CAPITULOS,
  retrato: {
    src: "/historias/fotos/juana-sillon.jpg",
    imagen: { width: 825, height: 1083 },
    alt: "Juana, de pelo canoso y abrigo café, sentada en un sillón",
    pie: "Juana.",
  },
  fotos: [FOTO_TORTA],
  // Las fechas tal como estaban en las fichas cuando se escribió (30 nov 2026).
  datos: [
    { personaId: PERSONAS.juana, hecho: "BIRT", fecha: "1910-09-29", que: "Nacimiento de Juana" },
    { personaId: PERSONAS.juana, hecho: "DEAT", fecha: "2008-01-03", que: "Muerte de Juana" },
    { personaId: PERSONAS.juana, hecho: "MARR", fecha: "1936-03-07", que: "Matrimonio de Juana" },
    { personaId: PERSONAS.mariaDelCarmen, hecho: "BIRT", fecha: "1891-04-15", que: "Nacimiento de María del Carmen" },
    { personaId: PERSONAS.mariaDelCarmen, hecho: "BAPM", fecha: "1891-05-05", que: "Bautismo de María del Carmen" },
    { personaId: PERSONAS.juanDeDios, hecho: "MARR", fecha: "1890-08-19", que: "Matrimonio de Juan de Dios y María" },
    { personaId: PERSONAS.juanaIbarra, hecho: "BURI", fecha: "1847-02-23", que: "Sepultura de Juana Ibarra" },
  ],
  final: {
    intro: "Todavía no sabemos cuándo llegaron María del Carmen y Juana a Santiago, ni por qué. Cualquier recuerdo, foto o papel puede ayudar.",
    preguntas: [
      "¿Cuándo llegaron a Santiago María del Carmen y Juana? ¿Llegaron juntas?",
      "¿Escuchaste en qué casa o barrio trabajó María del Carmen?",
      "¿Qué se contaba en la familia sobre Germán Barroso y Argentina?",
      "¿Hay fotos, cartas o certificados de Juana, de su mamá o de sus tías?",
      "¿Alguien recordó alguna vez Romeral o Curicó, o a las tías Sara y Ana Luisa?",
    ],
  },
};
