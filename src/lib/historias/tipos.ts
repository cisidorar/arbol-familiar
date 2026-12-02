// Las piezas de una historia. Los textos se escriben y revisan a mano (ver cada historia en esta carpeta).

import type { Region, Size } from "./zoom";

export type Respaldo = "acta" | "indice" | "relato" | "confirmar" | "sin-fuente";

export const RESPALDOS: Record<Respaldo, { nombre: string; explica: string }> = {
  acta: { nombre: "Acta", explica: "Está escrito en un documento de la época." },
  indice: { nombre: "Índice", explica: "La ficha cita un registro de FamilySearch, pero no hay foto del documento en el archivo." },
  relato: { nombre: "Relato familiar", explica: "Lo ha contado la familia; no hay documento." },
  confirmar: { nombre: "Por confirmar", explica: "Los documentos no coinciden o no alcanzan." },
  "sin-fuente": { nombre: "Sin fuente", explica: "Está en el árbol, pero no sabemos de dónde salió." },
};

export type Detalle = { clave: string; boton: string; texto: string; escrito: string; zona: Region };
/** Una imagen que se puede mirar de cerca por partes. */
export type Lamina = {
  imagen: Size;
  descripcion: string;
  detalles: Detalle[];
  /** Foto oscura o de tinta tenue: se muestra con más contraste (la original se abre aparte, sin cambios). */
  aclarar?: boolean;
};
export type Acta = Lamina & { fotoId: string };
/** Un mapa de época, guardado en public/. `aviso` dice qué no prueba; `fuente` enlaza su ficha. */
export type Mapa = Lamina & { src: string; aviso: string; fuente: { nombre: string; url: string } };
/** Una foto de la familia, completa, guardada en public/historias/fotos/. */
export type Foto = { src: string; imagen: Size; alt: string; pie: string };
export type Contexto = { texto: string; fuentes: { nombre: string; url: string }[] };

export type Capitulo = {
  /** Año: es también la dirección del capítulo. */
  anio: string;
  titulo: string;
  /** De quién se dice el parentesco con quien lee, y cómo nombrarlo. */
  persona: { id: string; nombre: string };
  relato: { texto: string; respaldo?: Respaldo }[];
  acta?: Acta;
  mapa?: Mapa;
  /** Una segunda imagen con su propio relato, más abajo (otro hecho del mismo año, o el lugar). */
  ademas?: { titulo: string; texto: { texto: string; respaldo?: Respaldo }[]; acta?: Acta; mapa?: Mapa };
  /** Dos datos que no pueden ser ciertos a la vez, lado a lado. */
  noCalza?: { pregunta: string; datos: { anio: string; texto: string }[]; cierre: string };
  contexto?: Contexto[];
  /** La historia que se cruza en este capítulo (la de la pareja); el enlace aparece cuando ya se puede leer. */
  otra?: string;
};

/** Una fecha de una ficha en la que se apoya el texto: si alguien la cambia, hay que releer la historia. */
export type Dato = { personaId: string; hecho: "BIRT" | "BAPM" | "DEAT" | "BURI" | "MARR"; fecha: string; que: string };

export type Sexo = "m" | "f";
/** Quién es una persona respecto de la de la historia: generaciones por encima de ella (0 = ella misma o su pareja). */
export type Pariente = { gen: number; sexo: Sexo };

/** Una historia contada desde una persona hacia atrás. "pronto": se anuncia en Inicio, pero todavía no se escribe. */
export type Historia = {
  /** La dirección: /historias/<slug>. */
  slug: string;
  /** Para decir el parentesco sin cuenta ("la abuela de…"). Por id de persona; la que falta no lleva frase. */
  parientes?: Record<string, Pariente>;
  estado: "lista" | "pronto";
  persona: { id: string; nombre: string; completo: string };
  /** Dónde ocurre, en pocas palabras ("Romeral y Curicó"). */
  lugar: string;
  /** El título de la portada. */
  pregunta: string;
  bajada: string;
  /** Un trozo de imagen pública para la tarjeta de Inicio (nunca un acta: puede ser de alguien vivo). */
  tarjeta?: { src: string; alt: string };
  capitulos: Capitulo[];
  /** La foto de la portada. */
  retrato?: Foto;
  /** Otras fotos, al terminar: sin fecha no se pueden poner en un año. */
  fotos?: Foto[];
  /** Para la portada, de los mayores a la persona de la historia: ayuda cuando se repiten los nombres. */
  quienes?: { nombres: string; quien: string }[];
  datos: Dato[];
  /** El cierre: lo que falta saber y las preguntas a la familia. */
  final: { intro: string; preguntas: string[] };
};
