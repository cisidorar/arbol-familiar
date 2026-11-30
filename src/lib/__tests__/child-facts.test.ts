import { describe, expect, it } from "vitest";
import { childEventRole, childPhotosByEvent, mergeSources, onlyYear } from "../child-facts";
import type { TimelineEntry } from "../timeline";

describe("childEventRole", () => {
  it("refleja nacimiento y bautismo, no el bautizo de un nieto ni otros hechos", () => {
    expect(childEventRole("BIRT", null)).toBe("birth");
    expect(childEventRole("EVEN", "Inscripción civil de nacimiento")).toBe("birth");
    expect(childEventRole("BAPM", null)).toBe("baptism");
    expect(childEventRole("EVEN", "Bautizo")).toBe("baptism");
    expect(childEventRole("EVEN", "Bautizo de su hija María Elena")).toBeNull();
    expect(childEventRole("DEAT", null)).toBeNull();
  });
});

describe("childPhotosByEvent", () => {
  const events = [
    { id: "n", type: "BIRT", subtype: null, year: 1891, description: null },
    { id: "b", type: "BAPM", subtype: null, year: 1891, description: null },
    { id: "d", type: "DEAT", subtype: null, year: 1987, description: null },
  ];
  it("respeta el vínculo guardado y, sin él, el título", () => {
    const out = childPhotosByEvent(events, [
      { id: "1", original_url: null, title: "Inscripción de nacimiento de Ana, 1891", event_ids: ["n"] },
      { id: "2", original_url: null, title: "Bautizo de Ana, 1891" },
      { id: "3", original_url: null, title: "Familia (libro 1)" },
    ]);
    expect([out.get("n")?.map((p) => p.id), out.get("b")?.map((p) => p.id), out.has("d")]).toEqual([["1"], ["2"], false]);
  });
});

describe("privacidad y fuentes", () => {
  it("de un hijo vivo, quien solo lee ve solo el año", () => {
    const full = { year: 1990, dateText: "3 de mayo de 1990", sortKey: "1990-05-03", place: "Buin", description: "x", sources: [{ title: "a", url: "u", quote: null }], photos: [{ id: "1" }], participants: [{ role: "r", name: "n", personId: null }] } as unknown as TimelineEntry;
    expect(onlyYear(full)).toMatchObject({ year: 1990, dateText: "1990", place: null, description: null, sources: [], photos: [], participants: [] });
  });
  it("no repite fuentes", () => {
    const a = { title: "a", url: "u", quote: null };
    expect(mergeSources([a], [a, { ...a, url: "v" }]).map((s) => s.url)).toEqual(["u", "v"]);
  });
});
