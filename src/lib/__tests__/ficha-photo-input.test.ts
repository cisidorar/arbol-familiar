import { describe, expect, it } from "vitest";
import { parsePromoteInput, parseUploadInput } from "../ficha-photo-input";

const id = "11111111-1111-1111-1111-111111111111";
const ok = { imageId: id, personIds: [id], kind: "bautizo", year: "1862", transcription: "  En la…  " };

describe("parsePromoteInput", () => {
  it("acepta lo correcto y limpia el texto", () => {
    expect(parsePromoteInput(ok, 2026)).toMatchObject({ year: 1862, transcription: "En la…", allowDuplicate: false });
    expect(parsePromoteInput({ ...ok, year: "", transcription: "", personIds: [id, id] }, 2026)).toMatchObject({ year: null, transcription: null, personIds: [id] });
  });
  it("rechaza lo incompleto o raro", () => {
    for (const bad of [null, { ...ok, imageId: "x" }, { ...ok, personIds: [] }, { ...ok, personIds: ["x"] }, { ...ok, kind: "foto" }, { ...ok, year: "62" }, { ...ok, year: "2090" }])
      expect(typeof parsePromoteInput(bad, 2026)).toBe("string");
  });
});

describe("parseUploadInput", () => {
  const form = (o: Record<string, string>) => {
    const f = new FormData();
    for (const [k, v] of Object.entries({ person: id, kind: "bautizo", year: "1891", ...o })) f.append(k, v);
    return f;
  };
  it("toma el hecho y el origen, si vienen", () => {
    expect(parseUploadInput(form({ event: id, source: "https://x.cl/a" }), 2026)).toMatchObject({ eventId: id, sourceUrl: "https://x.cl/a", personIds: [id] });
    expect(parseUploadInput(form({}), 2026)).toMatchObject({ eventId: null, sourceUrl: null });
  });
  it("rechaza un hecho o un enlace raros", () => {
    expect(typeof parseUploadInput(form({ event: "x" }), 2026)).toBe("string");
    expect(typeof parseUploadInput(form({ source: "javascript:alert(1)" }), 2026)).toBe("string");
  });
});
