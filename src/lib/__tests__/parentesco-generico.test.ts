import { describe, expect, it } from "vitest";
import { fraseDeParentesco, palabraDeParentesco, parentescoNeutral, parentescoPersonal } from "../historias/parentesco-generico";

describe("palabraDeParentesco", () => {
  it("nombra hasta trastatarabuelo y después cuenta generaciones", () => {
    expect(palabraDeParentesco(1, "f")).toBe("mamá");
    expect(palabraDeParentesco(2, "m")).toBe("abuelo");
    expect(palabraDeParentesco(3, "f")).toBe("bisabuela");
    expect(palabraDeParentesco(4, "m")).toBe("tatarabuelo");
    expect(palabraDeParentesco(5, "f")).toBe("trastatarabuela");
    expect(palabraDeParentesco(6, "f")).toBe("antepasada de 6 generaciones atrás");
    expect(palabraDeParentesco(0, "f")).toBe("");
  });
});

describe("parentescoPersonal", () => {
  it("suma las generaciones de quien lee y las de la persona", () => {
    // Quien es bisnieta de Luis Humberto y Juana (3): Luis es su bisabuelo, Clorinda (mamá de Luis) su tatarabuela.
    expect(parentescoPersonal(3, { gen: 0, sexo: "m" })).toBe("tu bisabuelo");
    expect(parentescoPersonal(3, { gen: 1, sexo: "f" })).toBe("tu tatarabuela");
    expect(parentescoPersonal(3, { gen: 2, sexo: "f" })).toBe("tu trastatarabuela");
  });
  it("una hija o hijo ve a la persona de la historia como su mamá o papá", () => {
    expect(parentescoPersonal(1, { gen: 0, sexo: "f" })).toBe("tu mamá");
  });
});

describe("parentescoNeutral", () => {
  it("habla desde la persona de la historia", () => {
    expect(parentescoNeutral({ gen: 2, sexo: "f" }, "Luis Humberto")).toBe("la abuela de Luis Humberto");
    expect(parentescoNeutral({ gen: 1, sexo: "m" }, "Luis Humberto")).toBe("el papá de Luis Humberto");
  });
  it("no dice nada de la persona misma", () => {
    expect(parentescoNeutral({ gen: 0, sexo: "m" }, "Luis Humberto")).toBeNull();
  });
});

describe("fraseDeParentesco", () => {
  const carlota = { gen: 2, sexo: "f" as const };
  it("sin respuesta, usa la forma neutral", () => {
    expect(fraseDeParentesco({ nombre: "Carlota", pariente: carlota, elegido: null, deQuien: "Luis Humberto" })).toBe("Carlota es la abuela de Luis Humberto.");
  });
  it("«otra relación» también queda neutral", () => {
    expect(fraseDeParentesco({ nombre: "Carlota", pariente: carlota, elegido: "otro", deQuien: "Luis Humberto" })).toBe("Carlota es la abuela de Luis Humberto.");
  });
  it("con respuesta, habla de tú", () => {
    expect(fraseDeParentesco({ nombre: "Carlota", pariente: carlota, elegido: 3, deQuien: "Luis Humberto" })).toBe("Carlota es tu trastatarabuela.");
  });
  it("sin datos de la persona, no inventa", () => {
    expect(fraseDeParentesco({ nombre: "Carlota", pariente: undefined, elegido: 3, deQuien: "Luis Humberto" })).toBeNull();
  });
});
