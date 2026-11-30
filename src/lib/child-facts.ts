// Lo que de un hijo o hija se muestra en la ficha de sus padres: su nacimiento y su bautismo, con el detalle,
// los padrinos, las fuentes y las fotos. Se registra una sola vez, en la ficha del hijo; acá solo se refleja.

import { photosByEntry } from "./photo-events";
import type { TimelineEntry, TimelineSource } from "./timeline";

export type FactPhoto = { id: string; original_url: string | null; title: string | null; transcription?: string | null; source_url?: string | null; event_ids?: string[] };

export type ChildEvent = {
  id: string;
  type: string;
  subtype: string | null;
  year: number | null;
  description: string | null;
};

/** ¿Este hecho del hijo es de su nacimiento o de su bautismo? Los demás son cosa suya y no se reflejan. */
export function childEventRole(type: string, subtype: string | null): "birth" | "baptism" | null {
  if (type === "BIRT") return "birth";
  if (type === "BAPM" || type === "CHR") return "baptism";
  if (type !== "EVEN") return null;
  const name = (subtype ?? "").trim();
  if (/^inscripci[oó]n civil de nacimiento$/i.test(name)) return "birth";
  // Solo "Bautizo" a secas: "Bautizo de su hija…" es de un nieto, no de esta persona.
  return /^(bautizo|bautismo)$/i.test(name) ? "baptism" : null;
}

/** Las fotos que corresponden a cada hecho del hijo, por id de hecho. Compiten todos sus hechos, como en su ficha. */
export function childPhotosByEvent(events: readonly ChildEvent[], photos: readonly FactPhoto[]): Map<string, FactPhoto[]> {
  const entries = events.map((e) => ({ kind: e.type, year: e.year, title: e.description ?? "", tag: e.subtype, person: null, edit: { id: e.id } }));
  return new Map([...photosByEntry(photos, entries).byEntry].map(([i, list]) => [events[i].id, list]));
}

/** Suma listas de fuentes sin repetir enlaces. */
export function mergeSources(...lists: TimelineSource[][]): TimelineSource[] {
  const seen = new Map<string, TimelineSource>();
  for (const s of lists.flat()) if (!seen.has(s.url ?? s.title)) seen.set(s.url ?? s.title, s);
  return [...seen.values()];
}

/** Lo que quien solo lee puede ver del nacimiento de un hijo vivo: quién es y el año. */
export function onlyYear(e: TimelineEntry): TimelineEntry {
  return { ...e, dateText: e.year != null ? String(e.year) : null, sortKey: e.year != null ? `${e.year}-01-01` : null, day: null, ageExact: false, place: null, placeInfo: null, description: null, sources: [], participants: [], photos: [], childApprox: null };
}
