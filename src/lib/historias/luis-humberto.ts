// "La historia de Luis Humberto", contada desde él hacia atrás. Borrador aprobado el 30 nov 2026. Los textos se
// escriben y revisan a mano: cada frase dice de dónde viene. Las zonas de las actas y del mapa se marcaron a mano
// sobre cada imagen, en fracciones de su ancho y alto. Las lecturas de las actas falta que las revise una persona.

import { FOTO_TORTA } from "./fotos";
import type { Capitulo, Historia, Mapa } from "./tipos";

const PERSONAS = {
  luis: "d4d9d473-6613-419b-bc2a-09448137953a",
  juan: "02a016d7-a102-4c2a-9142-ee76f6f07b9f",
  clorinda: "89e1d10a-21df-405e-a317-2558c65d86e2",
  isidoro: "37fc30ed-bfc3-4456-b489-82bfc3c36483",
  pabla: "5e5f152c-bab7-441f-a389-f4c44cb824fd",
  carlota: "21aa9f83-47ed-4ec2-bf6d-146611ccc1cc",
};

const luis = { id: PERSONAS.luis, nombre: "Luis Humberto" };

const MAPA_HUELQUEN: Mapa = {
  src: "/historias/huelquen-1931.jpg",
  imagen: { width: 2200, height: 2318 },
  descripcion: "Carta «Huelquén» de 1931: los campos y caminos de Culitrín, El Escorial y Chada, y el estero del Escorial",
  aviso: "La carta es de 1931, casi 30 años después de ese matrimonio: el lugar pudo haber cambiado. No muestra en qué casa vivía la familia.",
  fuente: {
    nombre: "Instituto Geográfico Militar, Biblioteca Nacional Digital (dominio público)",
    url: "https://www.bibliotecanacionaldigital.gob.cl/bnd/631/w3-article-154923.html",
  },
  detalles: [
    { clave: "escorial", boton: "El Escorial", texto: "Los novios declararon que vivían en El Escorial. En la carta está junto al estero del mismo nombre.", escrito: "El Escorial", zona: { x: 0.44, y: 0.5, w: 0.27, h: 0.105 } },
    { clave: "culitrin", boton: "Culitrín", texto: "En Culitrín nació Luis Humberto en 1913 y murió Clorinda en 1915.", escrito: "Culitrín", zona: { x: 0.34, y: 0.615, w: 0.18, h: 0.085 } },
    { clave: "chada", boton: "Chada", texto: "Junto a El Escorial, el acta del matrimonio parece nombrar también a Chada.", escrito: "Chada", zona: { x: 0.15, y: 0.68, w: 0.23, h: 0.1 } },
  ],
};

/** De lo más reciente a lo más antiguo: así se lee. */
const CAPITULOS: Capitulo[] = [
  {
    anio: "1999",
    titulo: "Ochenta y cinco años",
    persona: luis,
    relato: [
      { texto: "Luis Humberto Erasmo Balcázar González murió en Santiago el 29 de octubre de 1999. Tenía 85 años.", respaldo: "sin-fuente" },
      { texto: "En el árbol figura sepultado en el Cementerio Parque Santiago.", respaldo: "sin-fuente" },
      { texto: "Había nacido en el campo, cerca de Paine, y no alcanzó a conocer a su papá. Para saber qué pasó, vamos hacia atrás." },
    ],
  },
  {
    anio: "1936",
    titulo: "Se casa con Juana",
    persona: luis,
    otra: "juana",
    relato: [
      { texto: "El 7 de marzo de 1936, a las diez y media, Luis Humberto se casó con Juana del Carmen Barroso Ruz en la circunscripción Portales, en Santiago. Él tenía 22 años y ella, 25.", respaldo: "acta" },
      { texto: "Ella también venía del campo: había nacido en Romeral, cerca de Curicó." },
    ],
  },
  {
    anio: "1920",
    titulo: "Muere la abuela Carlota",
    persona: { id: PERSONAS.carlota, nombre: "Carlota" },
    relato: [
      { texto: "Carlota de las Mercedes Quintero García, la mamá de Clorinda y abuela de Luis Humberto, murió en Santiago en abril de 1920. El Registro Civil dio el permiso para sepultarla el 26 de abril. Vivía en la calle Cueto, número 95 o 98, y murió de un tumor abdominal.", respaldo: "acta" },
      { texto: "La sepultaron en el Cementerio General de Santiago.", respaldo: "acta" },
      { texto: "Luis Humberto tenía seis años. Ella vivía en Santiago, y él, en el campo, cerca de Paine. No sabemos si tuvo parte en su crianza." },
    ],
    acta: {
      fotoId: "78684f51-3138-4617-a0d3-1542fef5ef7d",
      imagen: { width: 1450, height: 2000 },
      aclarar: true,
      descripcion: "Permiso del Registro Civil, 1920, para sepultar a Carlota Quinteros García en el Cementerio General",
      detalles: [
        { clave: "dia", boton: "El día", texto: "El 26 de abril de 1920 se dio el permiso, para sepultarla después de las siete de la mañana del día 27.", escrito: "26 de Abril de 1920… Después de las 7 horas del día 27", zona: { x: 0.115, y: 0.667, w: 0.7, h: 0.085 } },
        { clave: "nombre", boton: "Su nombre", texto: "El permiso la anota como Quinteros García Carlota.", escrito: "…el cadáver de Quinteros García Carlota", zona: { x: 0.095, y: 0.745, w: 0.7, h: 0.075 } },
        { clave: "edad", boton: "Su edad", texto: "El permiso le da 75 años. Su estado civil se lee con dificultad.", escrito: "Su edad 75 años, su estado viuda [?]", zona: { x: 0.097, y: 0.812, w: 0.7, h: 0.058 } },
        { clave: "causa", boton: "Dónde y de qué", texto: "Murió en la calle Cueto, de un tumor abdominal.", escrito: "Falleció en Cueto 95 [?], por causa de tumor abdominal [?]", zona: { x: 0.097, y: 0.865, w: 0.7, h: 0.055 } },
      ],
    },
    noCalza: {
      pregunta: "¿Cuántos años tenía Carlota?",
      datos: [
        { anio: "1857", texto: "Su bautizo en Maipo anota que nació el 5 de mayo: en 1920 tendría 62 años." },
        { anio: "1920", texto: "El permiso de sepultura le da 75 años, es decir, nacida hacia 1845." },
      ],
      cierre: "Su matrimonio de 1878 le da apenas 15 años (hacia 1863). Son tres edades distintas, y como sus papás se casaron en 1846, la de 1845 es difícil. No sabemos cuál es la correcta.",
    },
    ademas: {
      titulo: "Dónde descansa",
      texto: [
        { texto: "El Cementerio General informa que Carlota estuvo sepultada en el nicho 1067, de la galería Norte Piedra, y que después otra persona ocupó ese nicho: ella ya no estaría ahí. Hoy no se sabe dónde están sus restos.", respaldo: "acta" },
        { texto: "Las fechas que da la carta del cementerio no coinciden con las de los otros documentos. Falta revisar la carta original.", respaldo: "confirmar" },
      ],
      acta: {
        fotoId: "d4ef14a4-5248-46a3-8e65-c2dada85a0c0",
        imagen: { width: 1227, height: 471 },
        descripcion: "Ficha del registro de nichos del Cementerio General: galería Norte Piedra, nicho 1067",
        detalles: [
          { clave: "nicho", boton: "El nicho", texto: "Galería Norte Piedra, nicho número 1067.", escrito: "Registro de Nichos Adultos. Galería: Norte Piedra. N.º 1067", zona: { x: 0.04, y: 0.1, w: 0.6, h: 0.27 } },
          { clave: "ocupa", boton: "Quién lo ocupó", texto: "La ficha anota a José Rivera, que no es de la familia. Carlota no aparece en esta ficha.", escrito: "11-10-56 José Rivera S.", zona: { x: 0.0, y: 0.5, w: 0.5, h: 0.12 } },
          { clave: "luego", boton: "Y después", texto: "En 2007 anotan la reducción de los restos de José Rivera y a Rosa Torres Valdés, en unión de cónyuges. Nada de esto es de Carlota.", escrito: "2.7.07 Reducción José Rivera. Rosa Torres Valdés", zona: { x: 0.0, y: 0.6, w: 0.6, h: 0.16 } },
        ],
      },
    },
  },
  {
    anio: "1915",
    titulo: "Queda sin mamá",
    persona: { id: PERSONAS.clorinda, nombre: "Clorinda" },
    relato: [
      { texto: "Clorinda González Quinteros, la mamá de Luis Humberto, murió de pulmonía en Culitrín el 22 de marzo de 1915, a las tres de la tarde. La sepultaron en el cementerio parroquial de Buin.", respaldo: "acta" },
      { texto: "Avisó al registro un hombre de 27 años que vivía en Alto de Jahuel. Se lee Osaías González; un hermano de Clorinda se llamaba Isaías.", respaldo: "confirmar" },
      { texto: "Luis Humberto tenía un año y tres meses. Todavía no sabemos quién lo crio." },
    ],
    acta: {
      fotoId: "9e5278f0-11cf-45e1-86c3-8e5ab953fdb7",
      imagen: { width: 2000, height: 1276 },
      aclarar: true,
      descripcion: "Libro de defunciones de Paine, 1915, con la inscripción de Clorinda González, en tinta tenue",
      detalles: [
        { clave: "nombre", boton: "Su nombre", texto: "La anotaron con los apellidos de su papá y su mamá.", escrito: "González i Quinteros Clorinda", zona: { x: 0.224, y: 0.585, w: 0.21, h: 0.068 } },
        { clave: "viuda", boton: "Viuda de Juan", texto: "Año y medio después de que él muriera, el acta de ella la nombra viuda de Juan Balcázar.", escrito: "Viuda de Juan Balcazar", zona: { x: 0.224, y: 0.795, w: 0.21, h: 0.052 } },
        { clave: "causa", boton: "Cuándo y de qué", texto: "El 22 de marzo a las tres de la tarde, en Culitrín, de pulmonía.", escrito: "Marzo veintidos de mil novecientos quince, a las tres de la tarde. Culitrin. Pulmonia", zona: { x: 0.43, y: 0.575, w: 0.157, h: 0.27 } },
        { clave: "aviso", boton: "Quién avisó", texto: "Un empleado de 27 años, de Alto de Jahuel. Ni él ni los testigos sabían firmar.", escrito: "Osaias [?] Gonzalez, veintisiete años, empleado, Alto de Jahuel", zona: { x: 0.592, y: 0.578, w: 0.158, h: 0.172 } },
      ],
    },
  },
  {
    anio: "1913",
    titulo: "El año más duro",
    persona: luis,
    relato: [
      { texto: "Luis Humberto nació en Culitrín el 16 de diciembre de 1913, a las doce del día. Su papá había muerto en agosto.", respaldo: "acta" },
      { texto: "Lo inscribió Manuel Jesús Quinteros. El acta dice que estuvo presente en el nacimiento.", respaldo: "acta" },
      { texto: "Según el árbol, era el marido de una hermana de Clorinda. Dos días antes habían tenido mellizos, y él inscribió a los tres el mismo día." },
      { texto: "Antes, en febrero, había nacido en Culitrín su hermana María Verenice, que vivió un día.", respaldo: "sin-fuente" },
    ],
    acta: {
      fotoId: "0c182fe3-77ed-4adf-9081-0005bafe839a",
      imagen: { width: 2000, height: 1367 },
      descripcion: "Libro de nacimientos de Paine con la inscripción de Luis Humberto Balcázar González, escrita a mano",
      detalles: [
        { clave: "nombre", boton: "Su nombre", texto: "Así quedó inscrito, con los apellidos de su papá y de su mamá.", escrito: "Balcázar González Luis Humberto Erasmo", zona: { x: 0.2, y: 0.585, w: 0.205, h: 0.08 } },
        { clave: "dia", boton: "El día y la hora", texto: "El 16 de diciembre de 1913, a las doce del día, en Culitrín.", escrito: "Diezisiseis de diciembre de mil novecientos trece, a las doce del día. Culitrín", zona: { x: 0.2, y: 0.665, w: 0.205, h: 0.2 } },
        { clave: "padres", boton: "Sus padres", texto: "Juan Balcázar y Clorinda González. La inscripción no dice que Juan hubiera muerto.", escrito: "Juan Balcázar… Clorinda González de Balcázar", zona: { x: 0.408, y: 0.58, w: 0.165, h: 0.33 } },
        { clave: "presente", boton: "Quién lo inscribió", texto: "Manuel Jesús Quinteros, de 29 años, comerciante. No firmó porque no sabía.", escrito: "El compareciente no firmó por no saber. Estuvo presente al nacimiento", zona: { x: 0.575, y: 0.578, w: 0.375, h: 0.2 } },
      ],
    },
    ademas: {
      titulo: "Cuatro meses antes: muere su papá",
      texto: [
        { texto: "Juan Balcázar Araya murió de neumonía en Santiago el 27 de agosto de 1913, a las cuatro y media de la tarde. El acta le da 45 años y lo dice natural de Buin.", respaldo: "acta" },
        { texto: "Al día siguiente se pagaron 160 pesos por un nicho perpetuo en el Cementerio Católico Parroquial.", respaldo: "acta" },
      ],
      acta: {
        fotoId: "bed6963e-0918-470e-ac75-0ca9d27bc1c2",
        imagen: { width: 2000, height: 583 },
        descripcion: "Inscripción de la defunción de Juan Balcázar Araya, 1913, escrita a mano",
        detalles: [
          { clave: "nombre", boton: "Su nombre", texto: "Juan Balcázar Araya, chileno, natural de Buin.", escrito: "Balcazar Araya Juan… natural de Buin", zona: { x: 0.19, y: 0.07, w: 0.22, h: 0.37 } },
          { clave: "casa", boton: "Dónde vivía", texto: "Anotaron su casa en Santiago. Como lugar de la muerte dice «el indicado».", escrito: "Eleuterio Ramírez setecientos sesenta i cuatro", zona: { x: 0.19, y: 0.69, w: 0.22, h: 0.14 } },
          { clave: "causa", boton: "Cuándo y de qué", texto: "El 27 de agosto, de neumonía.", escrito: "Agosto veintisiete de mil novecientos trece… neumonía", zona: { x: 0.405, y: 0.03, w: 0.175, h: 0.63 } },
          { clave: "padres", boton: "Sus padres", texto: "Isidro Balcázar y Pabla Araya. A su historia llegamos más atrás.", escrito: "Isidro Balcazar. Pabla Araya", zona: { x: 0.19, y: 0.82, w: 0.22, h: 0.17 } },
        ],
      },
    },
    contexto: [
      {
        texto: "En los primeros quince años del siglo XX, en Chile casi 300 de cada 1.000 niños morían antes de cumplir un año. Es una cifra del país: no dice de qué murieron las niñas de esta familia.",
        fuentes: [{ nombre: "Mortalidad infantil, Memoria Chilena", url: "https://www.memoriachilena.gob.cl/602/w3-article-93237.html" }],
      },
    ],
  },
  {
    anio: "1909",
    titulo: "Muere la abuela Pabla",
    persona: { id: PERSONAS.pabla, nombre: "Pabla" },
    relato: [
      { texto: "Pabla Araya Zúñiga, la abuela paterna de Luis Humberto, murió de un ataque al corazón en El Escorial el 22 de agosto de 1909, a las nueve de la mañana. Era viuda de Isidoro.", respaldo: "acta" },
      { texto: "El acta le da 80 años. Fue a avisar Gumercindo Balcázar, un gañán de 23 años que vivía en El Escorial y no sabía firmar.", respaldo: "acta" },
      { texto: "Faltaban cuatro años para que naciera Luis Humberto." },
    ],
    acta: {
      fotoId: "f00d3da3-5a72-4ec6-a8fc-aeb9ba14b00b",
      imagen: { width: 2000, height: 1337 },
      descripcion: "Libro de defunciones de Paine, 1909, con la inscripción de Pabla Araya Zúñiga, escrita a mano",
      detalles: [
        { clave: "nombre", boton: "Su nombre", texto: "La anotaron como Pabla Araya Zúñiga.", escrito: "Araya Zuñiga Pabla", zona: { x: 0.198, y: 0.188, w: 0.208, h: 0.075 } },
        { clave: "viuda", boton: "Viuda de Isidoro", texto: "Isidoro había muerto nueve años antes. Ella seguía viviendo en El Escorial.", escrito: "Viuda de Isidro Balcazar. Escorial", zona: { x: 0.198, y: 0.385, w: 0.208, h: 0.095 } },
        { clave: "causa", boton: "Cuándo y de qué", texto: "El 22 de agosto de 1909, a las nueve de la mañana, de un ataque al corazón.", escrito: "Agosto veinte y dos de mil novecientos nueve… Escorial. Ataque al corazon", zona: { x: 0.41, y: 0.184, w: 0.17, h: 0.298 } },
        { clave: "padres", boton: "Sus padres", texto: "Aquí figuran Belisario Araya y Pabla Zúñiga. En 1849 se había anotado otra cosa.", escrito: "Belisario Araya. Pabla Zuñiga", zona: { x: 0.198, y: 0.505, w: 0.208, h: 0.076 } },
      ],
    },
    noCalza: {
      pregunta: "¿Quiénes fueron los padres de Pabla?",
      datos: [
        { anio: "1849", texto: "Al casarse, el libro de la parroquia la anota como hija natural de Anastacia Araya." },
        { anio: "1909", texto: "Su acta de defunción nombra a Belisario Araya y Pabla Zúñiga." },
      ],
      cierre: "En 1849 era ella quien se casaba; en 1909 los datos los entregó otra persona. El árbol sigue la versión de 1909. No sabemos cuál es la correcta.",
    },
  },
  {
    anio: "1902",
    titulo: "Juan y Clorinda se casan por el civil",
    persona: { id: PERSONAS.juan, nombre: "Juan" },
    relato: [
      { texto: "El 19 de febrero de 1902, a las doce y media, Juan Balcázar y Clorinda González se casaron ante el oficial civil. Él declaró 30 años y ella, 23.", respaldo: "acta" },
      { texto: "Ya se habían casado por la iglesia en Buin, el 27 de diciembre de 1897.", respaldo: "indice" },
      { texto: "En el árbol, antes de Luis tuvieron tres niñas que murieron siendo guaguas: Margarita en 1901, Estervina en 1906 y María Verenice en 1913.", respaldo: "sin-fuente" },
    ],
    acta: {
      fotoId: "cc4848d6-a0a6-4936-a50f-95b71f394098",
      imagen: { width: 2000, height: 644 },
      aclarar: true,
      descripcion: "Acta civil del matrimonio de Juan Balcázar y Clorinda González, 1902, en tinta tenue",
      detalles: [
        { clave: "fecha", boton: "El día", texto: "Febrero 19 de 1902, a las doce y media.", escrito: "Febrero diez y nueve de mil novecientos dos, a las doce y media", zona: { x: 0.09, y: 0.02, w: 0.085, h: 0.5 } },
        { clave: "edades", boton: "Sus edades", texto: "Él, 30 años, empleado. Ella, 23, sin oficio anotado. Los dos solteros.", escrito: "Treinta años… Veinte y tres años", zona: { x: 0.178, y: 0.03, w: 0.215, h: 0.83 } },
        { clave: "padres", boton: "Padres y casa", texto: "Los padres de los dos, y la residencia: El Escorial.", escrito: "…Pabla Araya… Francisco González, Carlota Quintero. Escorial", zona: { x: 0.395, y: 0.04, w: 0.31, h: 0.52 } },
      ],
    },
    ademas: {
      titulo: "Dónde vivían",
      texto: [{ texto: "Las actas de la familia nombran tres lugares vecinos: El Escorial, Culitrín y Chada. Los tres aparecen en una misma carta de 1931.", respaldo: "acta" }],
      mapa: MAPA_HUELQUEN,
    },
  },
  {
    anio: "1900",
    titulo: "La firma de Juan",
    persona: { id: PERSONAS.juan, nombre: "Juan" },
    relato: [
      { texto: "El 24 de octubre de 1900, Isidoro Balcázar Bravo, el abuelo paterno de Luis, murió de cólico en El Escorial.", respaldo: "acta" },
      { texto: "Fue a avisar Juan Balcázar, empleado, de 28 años, que vivía en El Escorial. Y firmó el acta.", respaldo: "acta" },
      { texto: "Por el nombre, la edad y la casa, sería el papá de Luis Humberto. Si lo es, esta es su firma, escrita 13 años antes de que su hijo naciera.", respaldo: "confirmar" },
    ],
    acta: {
      fotoId: "3410e2dd-9082-4971-9000-561866249e50",
      imagen: { width: 2000, height: 1435 },
      descripcion: "Libro de defunciones de Buin, 1900, con la inscripción de Isidoro Balcázar y la firma de Juan Balcázar",
      detalles: [
        { clave: "firma", boton: "La firma", texto: "La firma de Juan Balcázar.", escrito: "Juan Balcázar", zona: { x: 0.732, y: 0.632, w: 0.23, h: 0.06 } },
        { clave: "avisa", boton: "Quién avisó", texto: "Juan Balcázar, de 28 años, empleado, domiciliado en El Escorial.", escrito: "Juan Balcazar. Veintiocho años. Empleado. Escorial", zona: { x: 0.555, y: 0.59, w: 0.175, h: 0.2 } },
        { clave: "isidoro", boton: "Isidoro", texto: "El acta le da 90 años, pero otros documentos hacen pensar que tenía unos 71.", escrito: "Balcazar Bravo Isidoro… Noventa años… Casado con Pabla Araya", zona: { x: 0.17, y: 0.585, w: 0.215, h: 0.17 } },
        { clave: "lugar", boton: "Dónde y de qué", texto: "Murió en El Escorial, de cólico.", escrito: "Veinticuatro de Octubre de mil novecientos… Escorial. Cólico", zona: { x: 0.385, y: 0.59, w: 0.175, h: 0.22 } },
      ],
    },
  },
  {
    anio: "1849",
    titulo: "Los abuelos: Isidoro y «Paula»",
    persona: { id: PERSONAS.isidoro, nombre: "Isidoro" },
    relato: [
      { texto: "El 5 de marzo de 1849, en la parroquia de Maipú, se casaron Isidoro Balcázar y Pabla Araya, que el libro llama Paula.", respaldo: "acta" },
      { texto: "Él era gañán, es decir, peón de campo; tenía 20 años y era hijo de Gregorio Balcázar y Dominga Bravo. Ella tenía 23 y era hija de Anastacia Araya.", respaldo: "acta" },
    ],
    acta: {
      fotoId: "d7cc9813-2839-489f-ab7b-cd7dd8cd66d1",
      imagen: { width: 2000, height: 1481 },
      descripcion: "Libro de matrimonios de la parroquia de Maipú, 1849, escrito a mano",
      detalles: [
        { clave: "apunte", boton: "Su anotación", texto: "Entre los matrimonios de esos días está el de ellos.", escrito: "Ysidoro Valcasa con Paula Araya. Gañan", zona: { x: 0.505, y: 0.272, w: 0.46, h: 0.315 } },
        { clave: "dia", boton: "El día", texto: "El 5 de marzo de 1849, en la iglesia parroquial de Maipú.", escrito: "En esta Yg.ª parroquial de Maipú á cinco de Marzo de mil ochocientos cuarenta y nueve", zona: { x: 0.603, y: 0.272, w: 0.36, h: 0.065 } },
        { clave: "novios", boton: "Quiénes eran", texto: "Él, hijo de Gregorio y Dominga. Ella, hija de Anastacia Araya.", escrito: "…legítimo de Gregorio Valcasa, y de Dominga Bravo… hija natural de Anastacia Araya", zona: { x: 0.603, y: 0.41, w: 0.36, h: 0.14 } },
        { clave: "margen", boton: "La nota al margen", texto: "Anota que el 23 de abril recibieron las velaciones, la bendición de la iglesia que completaba el matrimonio.", escrito: "Se velaron p.r el mismo Reyes el 23 de Abril de 1849", zona: { x: 0.505, y: 0.355, w: 0.098, h: 0.062 } },
      ],
    },
  },
];

export const LUIS_HUMBERTO: Historia = {
  slug: "luis-humberto",
  // Generaciones por encima de Luis Humberto (0 = él). Carlota es la mamá de Clorinda; Isidoro y Pabla, los papás de Juan.
  parientes: {
    [PERSONAS.luis]: { gen: 0, sexo: "m" },
    [PERSONAS.juan]: { gen: 1, sexo: "m" },
    [PERSONAS.clorinda]: { gen: 1, sexo: "f" },
    [PERSONAS.isidoro]: { gen: 2, sexo: "m" },
    [PERSONAS.pabla]: { gen: 2, sexo: "f" },
    [PERSONAS.carlota]: { gen: 2, sexo: "f" },
  },
  estado: "lista",
  persona: { id: PERSONAS.luis, nombre: "Luis Humberto", completo: "Luis Humberto Erasmo Balcázar González" },
  lugar: "Buin y Paine",
  pregunta: "¿Quién fue el papá que Luis Humberto no conoció?",
  bajada: "Luis Humberto Balcázar González nació en el campo, cerca de Paine, cuatro meses después de morir su papá. Su historia se cuenta hacia atrás, con las actas de su familia.",
  tarjeta: { src: "/historias/fotos/luis-tarjeta.jpg", alt: "Tres personas sentadas; Luis Humberto, de chaleco azul, a la izquierda" },
  capitulos: CAPITULOS,
  retrato: {
    src: "/historias/fotos/tres-sentados.jpg",
    imagen: { width: 1427, height: 1102 },
    alt: "Tres personas sentadas; Luis Humberto, de chaleco azul, a la izquierda",
    pie: "Luis Humberto, a la izquierda.",
  },
  fotos: [FOTO_TORTA],
  quienes: [
    { nombres: "Isidoro y Pabla", quien: "sus abuelos paternos" },
    { nombres: "Francisco y Carlota", quien: "sus abuelos maternos" },
    { nombres: "Juan y Clorinda", quien: "sus papás" },
    { nombres: "Luis Humberto", quien: "se casó con Juana" },
  ],
  // Las fechas tal como estaban en las fichas cuando se escribió (30 nov 2026).
  datos: [
    { personaId: PERSONAS.luis, hecho: "BIRT", fecha: "1913-12-16", que: "Nacimiento de Luis Humberto" },
    { personaId: PERSONAS.luis, hecho: "MARR", fecha: "1936-03-07", que: "Matrimonio de Luis Humberto" },
    { personaId: PERSONAS.luis, hecho: "DEAT", fecha: "1999-10-29", que: "Muerte de Luis Humberto" },
    { personaId: PERSONAS.clorinda, hecho: "DEAT", fecha: "1915-03-22", que: "Muerte de Clorinda" },
    { personaId: PERSONAS.juan, hecho: "DEAT", fecha: "1913-08-27", que: "Muerte de Juan" },
    { personaId: PERSONAS.juan, hecho: "MARR", fecha: "1897-12-27", que: "Matrimonio religioso de Juan y Clorinda" },
    { personaId: PERSONAS.isidoro, hecho: "DEAT", fecha: "1900-10-24", que: "Muerte de Isidoro" },
    { personaId: PERSONAS.isidoro, hecho: "MARR", fecha: "1849-03-05", que: "Matrimonio de Isidoro y Pabla" },
    { personaId: PERSONAS.pabla, hecho: "DEAT", fecha: "1909-08-22", que: "Muerte de Pabla" },
    { personaId: PERSONAS.carlota, hecho: "DEAT", fecha: "1920-04-26", que: "Muerte de Carlota" },
  ],
  final: {
    intro: "Todavía no sabemos quién crio a Luis Humberto, ni cuándo se fue a Santiago. Cualquier recuerdo, foto o papel puede ayudar.",
    preguntas: [
      "¿Quién crio a Luis Humberto? ¿Se habló alguna vez de unos tíos de apellido Quinteros?",
      "¿Él hablaba de sus papás? ¿Contaba que no conoció a su papá?",
      "¿Escuchaste qué hacía Juan Balcázar en Santiago en 1913?",
      "¿Cuándo llegó Luis Humberto a Santiago, en qué trabajó y cómo conoció a Juana?",
      "¿Hay fotos, cartas o certificados de Luis, o de su familia de Buin y Paine?",
    ],
  },
};
