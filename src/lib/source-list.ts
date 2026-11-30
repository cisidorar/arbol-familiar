// La pestaña "Fuentes" de la ficha: separa lo que respalda hechos propios de lo que viene de la familia, y le pone
// un nombre que se entienda a las fuentes que solo tienen el nombre de un sitio.

import type { TimelineEntry, TimelineSource } from "./timeline";

/** Hechos que son de un hijo/a o de la pareja, no de la persona de la ficha. Un matrimonio es de los dos: es suyo. */
const FAMILY_KINDS = new Set(["CHILD_BIRT", "CHILD_BAPM", "SPOUSE_DEAT"]);

const SITE = /^(www\.)?([a-z0-9-]+\.)+(org|com|cl|net|ar|es)$/i;

/** "familysearch.org" no dice nada: se dice que es un registro y de dónde. El acta la nombra la línea de contexto. */
export function readableSourceTitle(title: string): string {
  const t = title.trim();
  if (!SITE.test(t)) return title;
  return /familysearch/i.test(t) ? "Registro en FamilySearch" : `Página en ${t.replace(/^www\./i, "")}`;
}

type Entry = Pick<TimelineEntry, "kind" | "title" | "tag" | "year" | "sources" | "person">;
export type ListedSource = { source: TimelineSource; context: string };

/** De qué hecho es: "Nacimiento de la hija Sara del Carmen · 1892", "Matrimonio con María · 1890". */
function contextOf(e: Entry): string {
  const what = (e.tag ?? e.title).replace(/[.:]$/, "").trim();
  const who = e.person ? ` ${e.person.name}` : "";
  return [`${what}${who}`, e.year].filter(Boolean).join(" · ");
}

export function splitSources(entries: readonly Entry[]): { own: ListedSource[]; family: ListedSource[] } {
  const seen = new Set<string>();
  const out = { own: [] as ListedSource[], family: [] as ListedSource[] };
  // Primero los hechos propios: una fuente que respalda ambos queda entre las suyas.
  for (const family of [false, true]) {
    for (const e of entries) {
      if (FAMILY_KINDS.has(e.kind) !== family) continue;
      for (const s of e.sources) {
        const key = s.url ?? s.title;
        if (seen.has(key)) continue;
        seen.add(key);
        out[family ? "family" : "own"].push({ source: { ...s, title: readableSourceTitle(s.title) }, context: contextOf(e) });
      }
    }
  }
  return out;
}
