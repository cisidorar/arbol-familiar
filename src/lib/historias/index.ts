// Todas las historias de la familia. Cada una se escribe en su propio archivo; aquí solo se juntan y se buscan.
// Las que están "pronto" se anuncian en Inicio para que se vea que la colección crece.

import { JUANA } from "./juana";
import { LUIS_HUMBERTO } from "./luis-humberto";
import type { Historia } from "./tipos";

export type { Historia } from "./tipos";

const pronto = (slug: string, id: string, nombre: string, completo: string, lugar: string): Historia => ({
  slug,
  estado: "pronto",
  persona: { id, nombre, completo },
  lugar,
  pregunta: "",
  bajada: "",
  capitulos: [],
  datos: [],
  final: { intro: "", preguntas: [] },
});

/** En el orden en que se muestran: las parejas juntas. */
export const HISTORIAS: Historia[] = [
  JUANA,
  LUIS_HUMBERTO,
  pronto("rosa-elvira", "43c9927e-9d34-441b-bec1-408fd316b484", "Rosa Elvira", "Rosa Elvira Canelo", "Viña del Mar y Valparaíso"),
  pronto("manuel-jesus", "b9392762-98c4-41cf-a8c4-5ecd47ceb54b", "Manuel Jesús", "Manuel Jesús Zamora Galdamez", "Aconcagua"),
];

/** Una historia que ya se puede leer. */
export const historiaLista = (slug: string) => HISTORIAS.find((h) => h.slug === slug && h.estado === "lista") ?? null;

/** La historia que parte en esta persona, si ya se puede leer (para el botón de su ficha). */
export const historiaDePersona = (personId: string) => HISTORIAS.find((h) => h.persona.id === personId && h.estado === "lista") ?? null;

export const capituloDe = (h: Historia, anio: string) => h.capitulos.findIndex((c) => c.anio === anio);

/** Las fotos de actas que usa cada historia, con el capítulo donde aparecen. */
export const fotosDeHistorias = () =>
  HISTORIAS.flatMap((h) =>
    h.capitulos.flatMap((c) => [c.acta, c.ademas?.acta].flatMap((a) => (a ? [{ fotoId: a.fotoId, historia: h, anio: c.anio }] : []))),
  );

/** Dónde se usa una foto, en palabras: para avisar antes de eliminarla. */
export const usosDeFoto = (fotoId: string) =>
  fotosDeHistorias()
    .filter((u) => u.fotoId === fotoId)
    .map((u) => `la historia de ${u.historia.persona.nombre} (${u.anio})`);
