import { describe, expect, it } from "vitest";
import { entryForPhoto } from "../photo-events";
import { PHOTO_KINDS, photoTitle } from "../photo-title";

const e = (kind: string, title = kind, year = 1900) => ({ kind, year, title, tag: null, person: null });
const vida = [e("BIRT"), e("BAPM", "Bautismo"), e("EVEN", "Información matrimonial"), e("MARR"), e("DEAT"), e("BURI"), e("EVEN", "Inscripción civil de nacimiento")];

describe("photoTitle", () => {
  it("nombra a una o dos personas, con o sin año", () => {
    expect(photoTitle("matrimonio", ["Ana", "Juan"], 1885)).toBe("Matrimonio de Ana y Juan, 1885");
    expect(photoTitle("bautizo", ["Ana"], null)).toBe("Bautizo de Ana");
  });

  it("cada tipo de acta queda junto a su hecho, aunque el nombre tenga palabras que confunden", () => {
    const donde: Record<string, number> = { bautizo: 1, nacimiento: 6, informacion: 2, matrimonio: 3, defuncion: 4, sepultura: 5, otro: -1 };
    for (const k of PHOTO_KINDS) expect([k.key, entryForPhoto(photoTitle(k.key, ["Ana Pérez"], 1900), vida)]).toEqual([k.key, donde[k.key]]);
  });
});
