// Cómo se dicen en la ficha algunas cosas para que las entienda cualquiera de la familia.

/**
 * Quita las partes repetidas de un lugar: "Romeral, Curicó, Romeral, Región del Maule" →
 * "Romeral, Curicó, Región del Maule". Conserva el orden y la primera aparición.
 */
export function uniquePlaceParts(...parts: (string | null | undefined)[]): string {
  const seen = new Set<string>();
  return parts
    .flatMap((p) => (p ?? "").split(","))
    .map((p) => p.trim())
    .filter((p) => p && !seen.has(p.toLowerCase()) && Boolean(seen.add(p.toLowerCase())))
    .join(", ");
}

/**
 * El oficio, corto, para el resumen de arriba: de "Cocinera. Llegó a Santiago a trabajar…" queda "Cocinera".
 * El relato completo sigue en la línea de vida.
 */
export function shortJob(text: string): string {
  const first = text.split(/(?<=\p{Ll}{3})\.\s+(?=\p{Lu})/u)[0].replace(/\.$/, "").trim();
  return first.length > 60 ? `${first.slice(0, 57).replace(/\s+\S*$/, "")}…` : first;
}

/** El botón de la tarjeta del árbol cuando "Solo mi familia" deja gente fuera. */
export const moreRelativesText = (n: number) => (n === 1 ? "Ver 1 familiar más" : `Ver ${n} familiares más`);
