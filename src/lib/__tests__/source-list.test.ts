import { describe, expect, it } from "vitest";
import { readableSourceTitle, splitSources } from "../source-list";

const src = (url: string, title = "familysearch.org") => ({ url, title, quote: null });
const e = (kind: string, title: string, sources: ReturnType<typeof src>[], who: string | null = null) => ({ kind, title, tag: null, year: 1890, sources, person: who ? { id: who, name: who } : null });

describe("fuentes de la ficha", () => {
  it("separa las suyas de las de la familia, sin repetir", () => {
    const out = splitSources([e("CHILD_BIRT", "Nacimiento de la hija", [src("a"), src("b")], "Sara"), e("MARR", "Matrimonio con", [src("a")], "María")]);
    expect(out.own.map((s) => [s.source.url, s.context])).toEqual([["a", "Matrimonio con María · 1890"]]);
    expect(out.family.map((s) => [s.source.url, s.context])).toEqual([["b", "Nacimiento de la hija Sara · 1890"]]);
  });
  it("nombra las que solo dicen el sitio y respeta las demás", () => {
    expect(readableSourceTitle("familysearch.org")).toBe("Registro en FamilySearch");
    expect(readableSourceTitle("www.ejemplo.cl")).toBe("Página en ejemplo.cl");
    expect(readableSourceTitle("Libro de sepulturas, 1847")).toBe("Libro de sepulturas, 1847");
  });
});
