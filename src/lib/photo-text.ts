// El texto de una foto de acta puede venir ordenado en partes ("Clasificación:", "Resumen:", "Transcripción:",
// "Notas:") o ser solo la transcripción (las más antiguas).

/** La clasificación y el resumen, para mostrar bajo la miniatura; null si el texto no los trae. */
export function photoSummary(text: string | null | undefined): { kind: string | null; summary: string; partial: boolean } | null {
  if (!text) return null;
  const line = (label: string) => new RegExp(`${label}: (.+)`).exec(text)?.[1]?.trim() ?? null;
  const summary = line("Resumen");
  return summary ? { kind: line("Clasificación"), summary, partial: text.startsWith("Lectura parcial") } : null;
}
