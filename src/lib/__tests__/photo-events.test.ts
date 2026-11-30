import { describe, expect, it } from "vitest";
import { entryForPhoto, photosByEntry } from "../photo-events";

const e = (kind: string, year: number | null, title = kind, person: string | null = null) => ({ kind, year, title, tag: null, person: person ? { id: person } : null });

const rosa = [
  e("BIRT", 1896, "Nacimiento"),
  e("EVEN", 1896, "Inscripción civil de nacimiento"),
  e("EVEN", 1896, "Bautizo"),
  e("EVEN", 1912, "Bautizo de su hija María Elena Muñoz (Panquehue)"),
  e("SPOUSE_DEAT", 1967, "Fallecimiento del esposo", "m"),
  e("DEAT", 1975, "Defunción"),
  e("BURI", null, "Sepultura"),
];

describe("entryForPhoto", () => {
  it("cada acta va al hecho de su clase y de su año", () => {
    expect(entryForPhoto("Inscripción de nacimiento nº 100, Viña del Mar, 2 mar 1896: madre no declarada", rosa)).toBe(1);
    expect(entryForPhoto("Bautizo de Rosa Elvira, Viña del Mar, 12 mar 1896", rosa)).toBe(2);
    expect(entryForPhoto("Bautizo en Panquehue de María Elena, 1912 (madre Elvira Canelo)", rosa)).toBe(3);
  });

  it("sin inscripción o bautizo anotados, la de la propia persona va a Nacimiento", () => {
    const solo = [e("BIRT", 1896, "Nacimiento"), e("DEAT", 1975)];
    expect(entryForPhoto("Inscripción de nacimiento, 1896", solo)).toBe(0);
    expect(entryForPhoto("Bautizo de Rosa, 1896", solo)).toBe(0);
  });

  it("no fuerza un acta en un hecho de otro año", () => {
    // El bautizo de un hijo que no está en la línea de vida de la madre.
    expect(entryForPhoto("Bautizo de Juan de Dios López, Teno, 1843", [e("BIRT", 1819), e("DEAT", 1847)])).toBe(-1);
  });

  it("matrimonio e información matrimonial no se confunden", () => {
    const h = [e("EVEN", 1890, "Información matrimonial"), e("MARR", 1890, "Matrimonio con", "x")];
    expect(entryForPhoto("Información matrimonial de A y B, 12 jul 1890", h)).toBe(0);
    expect(entryForPhoto("Matrimonio de A y B, 1890 (partida 2955)", h)).toBe(1);
  });

  it("sepultura: la propia, también sin año; sin año y con dos candidatos no adivina", () => {
    expect(entryForPhoto("Permiso de sepultura de Rosa", rosa)).toBe(6);
    expect(entryForPhoto("Registro del Cementerio Parroquial, 1913", [e("DEAT", 1913), e("BURI", 1913)])).toBe(1);
    expect(entryForPhoto("Partida de sepultura", [e("BURI", 1888), e("BURI", 1909)])).toBe(-1);
  });

  it("lo que no se reconoce queda suelto", () => {
    const { byEntry, rest } = photosByEntry([{ title: "Familia Canelo en Viña del Mar (libro 1)" }, { title: "Bautizo, 1896" }], rosa);
    expect(rest).toHaveLength(1);
    expect(byEntry.get(2)).toHaveLength(1);
  });
});

describe("vínculo guardado con el hecho", () => {
  const h = [{ ...e("BIRT", 1891), edit: { id: "n" } }, { ...e("BAPM", 1891), edit: { id: "b" } }];
  it("manda sobre lo que diga el título", () => {
    expect([...photosByEntry([{ title: "Bautizo de Ana, 1891", event_ids: ["n"] }], h).byEntry.keys()]).toEqual([0]);
    expect([...photosByEntry([{ title: "Documento de Ana", event_ids: ["b"] }], h).byEntry.keys()]).toEqual([1]);
  });
  it("si el hecho ya no está, se deduce por el título", () => {
    expect([...photosByEntry([{ title: "Bautizo de Ana, 1891", event_ids: ["borrado"] }], h).byEntry.keys()]).toEqual([1]);
  });
});
