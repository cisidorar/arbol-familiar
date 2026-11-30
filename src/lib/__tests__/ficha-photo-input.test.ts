import { describe, expect, it } from "vitest";
import { parsePromoteInput } from "../ficha-photo-input";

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
