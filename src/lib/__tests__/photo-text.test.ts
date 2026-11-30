import { describe, expect, it } from "vitest";
import { photoSummary } from "../photo-text";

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
