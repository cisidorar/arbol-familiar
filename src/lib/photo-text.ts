// El texto de una foto de acta puede venir ordenado en partes ("Clasificación:", "Resumen:", "Transcripción:",
// "Notas:") o ser solo la transcripción (las más antiguas).

/** La clasificación y el resumen, para mostrar bajo la miniatura; null si el texto no los trae. */
export function photoSummary(text: string | null | undefined): { kind: string | null; summary: string; partial: boolean } | null {
  if (!text) return null;
  const line = (label: string) => new RegExp(`${label}: (.+)`).exec(text)?.[1]?.trim() ?? null;
  const summary = line("Resumen");
  return summary ? { kind: line("Clasificación"), summary, partial: text.startsWith("Lectura parcial") } : null;
}

/** Un acta que todavía no se sabe si es de esa persona: su título lleva la pregunta ("¿es nuestro Juan de Dios?"). */
export const isUnconfirmed = (title: string | null | undefined) => /¿[^¿?]+\?/.test(title ?? "");

/**
 * El texto completo en sus partes, para leerlo en orden en el visor. Una transcripción antigua (sin partes) queda
 * entera en `transcript`.
 */
export function photoSections(text: string): { kind: string | null; summary: string | null; transcript: string | null; notes: string[]; partial: boolean } {
  const r = photoSummary(text);
  if (!r) return { kind: null, summary: null, transcript: text.trim(), notes: [], partial: text.startsWith("Lectura parcial") };
  const blocks = text.split(/\n\s*\n/);
  const out = { kind: r.kind, summary: r.summary, transcript: null as string | null, notes: [] as string[], partial: r.partial };
  let inTranscript = false;
  for (const block of blocks) {
    const b = block.trim();
    if (/^(Lectura parcial\. )?Clasificación:|^Resumen:/.test(b)) continue;
    if (b.startsWith("Transcripción:")) {
      out.transcript = b.slice("Transcripción:".length).trim();
      inTranscript = true;
    } else if (b.startsWith("Notas:")) {
      out.notes.push(b.slice("Notas:".length).trim());
      inTranscript = false;
    } else if (/^\(Transcripción de /.test(b)) {
      out.notes.push(b.replace(/^\(|\)$/g, ""));
      inTranscript = false;
    } else if (inTranscript) out.transcript += `\n\n${b}`; // una transcripción con párrafos propios
    else out.notes.push(b);
  }
  return out;
}
