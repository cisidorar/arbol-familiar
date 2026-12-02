import { describe, expect, it } from "vitest";
import { palabraDeParentesco, parentescoNeutral } from "../historias/parentesco-generico";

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

describe("parentescoNeutral", () => {
  it("habla desde la persona de la historia", () => {
    expect(parentescoNeutral({ gen: 2, sexo: "f" }, "Luis Humberto")).toBe("la abuela de Luis Humberto");
    expect(parentescoNeutral({ gen: 1, sexo: "m" }, "Luis Humberto")).toBe("el papá de Luis Humberto");
    expect(parentescoNeutral({ gen: 3, sexo: "f" }, "Juana")).toBe("la bisabuela de Juana");
  });
  it("no dice nada de la persona misma", () => {
    expect(parentescoNeutral({ gen: 0, sexo: "m" }, "Luis Humberto")).toBeNull();
  });
});
