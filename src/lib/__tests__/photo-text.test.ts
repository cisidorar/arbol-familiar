import { describe, expect, it } from "vitest";
import { isUnconfirmed, photoSections, photoSummary } from "../photo-text";

describe("photoSummary", () => {
  it("saca la clasificación y el resumen", () => {
    const t = "Lectura parcial. Clasificación: Bautizo.\n\nResumen: Se bautizó a Juan.\n\nTranscripción:\nEn la…";
    expect(photoSummary(t)).toEqual({ kind: "Bautizo.", summary: "Se bautizó a Juan.", partial: true });
  });
  it("una transcripción antigua, sin partes, no tiene resumen", () => {
    expect(photoSummary("En veinti i tres de Febrero: Sepulté el cadáver…")).toBeNull();
    expect(photoSummary(null)).toBeNull();
  });
});

describe("isUnconfirmed", () => {
  it("reconoce la pregunta en el título", () => {
    expect(isUnconfirmed("Bautizo de Juan (¿es nuestro Juan?)")).toBe(true);
    expect(isUnconfirmed("Bautizo de Juan, Tutuquén [?], 1843")).toBe(false);
    expect(isUnconfirmed(null)).toBe(false);
  });
});

describe("photoSections", () => {
  it("separa resumen, transcripción (con sus párrafos) y notas", () => {
    const t = "Clasificación: Sepultura.\n\nResumen: Dos papeles.\n\nTranscripción:\n[Papel 1] uno\n\n[Papel 2] dos\n\nNotas: Falta una.\n\n(Transcripción de Claude; falta revisar.)";
    expect(photoSections(t)).toEqual({ kind: "Sepultura.", summary: "Dos papeles.", transcript: "[Papel 1] uno\n\n[Papel 2] dos", notes: ["Falta una.", "Transcripción de Claude; falta revisar."], partial: false });
  });
  it("una antigua queda entera como transcripción", () => {
    expect(photoSections("Sepulté el cadáver…")).toMatchObject({ summary: null, transcript: "Sepulté el cadáver…", notes: [] });
  });
});
