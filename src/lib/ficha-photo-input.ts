// Revisa lo que manda el formulario "Pasar a la ficha". Lógica pura, para poder probarla.

import type { PromoteInput } from "./data/ficha-photos";
import { isPhotoKind } from "./photo-title";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const MAX_PEOPLE = 4;
const MAX_TEXT = 20_000;

export function parsePromoteInput(body: unknown, thisYear: number): PromoteInput | string {
  const b = (body ?? {}) as Record<string, unknown>;
  if (typeof b.imageId !== "string" || !UUID.test(b.imageId)) return "Falta la foto.";
  const ids = Array.isArray(b.personIds) ? [...new Set(b.personIds)] : [];
  if (!ids.length) return "Elige al menos a una persona.";
  if (ids.length > MAX_PEOPLE || !ids.every((x): x is string => typeof x === "string" && UUID.test(x))) return `Elige entre 1 y ${MAX_PEOPLE} personas.`;
  if (!isPhotoKind(b.kind)) return "Elige qué tipo de acta es.";
  const raw = String(b.year ?? "").trim();
  const year = raw ? Number(raw) : null;
  if (year !== null && (!/^\d{4}$/.test(raw) || year < 1500 || year > thisYear)) return `Escribe el año con cuatro números, entre 1500 y ${thisYear}.`;
  const transcription = typeof b.transcription === "string" ? b.transcription.trim() : "";
  if (transcription.length > MAX_TEXT) return "La transcripción es demasiado larga.";
  return { imageId: b.imageId, personIds: ids, kind: b.kind, year, transcription: transcription || null, allowDuplicate: b.allowDuplicate === true };
}
