import { describe, expect, it } from "vitest";
import { moreRelativesText, shortJob, uniquePlaceParts } from "../plain-words";
import { relationLabel } from "../origins";

describe("uniquePlaceParts", () => {
  it("quita lo repetido y respeta el orden", () => {
    expect(uniquePlaceParts("Romeral, Curicó", "Romeral", "Región del Maule")).toBe("Romeral, Curicó, Región del Maule");
    expect(uniquePlaceParts("Buin", "Buin", null)).toBe("Buin");
  });
});

describe("shortJob", () => {
  it("deja solo el oficio cuando viene con su historia", () => {
    expect(shortJob("Cocinera. Llegó a Santiago a trabajar como cocinera. Relato familiar.")).toBe("Cocinera");
    expect(shortJob("Talabartero/Monturero")).toBe("Talabartero/Monturero");
  });
  it("no corta en una abreviatura y acorta lo muy largo", () => {
    expect(shortJob("Empleado de la Cía. Chilena")).toBe("Empleado de la Cía. Chilena");
    expect(shortJob("a ".repeat(60)).length).toBeLessThanOrEqual(60);
  });
});

describe("palabras claras", () => {
  it("parientes lejanos y botón del árbol", () => {
    expect(relationLabel(5, "F")).toBe("trastatarabuela");
    expect(relationLabel(6, "F")).toBe("antepasada de 6 generaciones atrás");
    expect([moreRelativesText(1), moreRelativesText(4)]).toEqual(["Ver 1 familiar más", "Ver 4 familiares más"]);
  });
});
