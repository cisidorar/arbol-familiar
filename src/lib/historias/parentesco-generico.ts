// El parentesco de las historias para quien no tiene un lugar en el árbol. El texto habla siempre desde la persona de la
// historia ("la abuela de Luis Humberto"): es igual para todos y no hace falta saber quién lee ni la base de datos.

import type { Pariente, Sexo } from "./tipos";

const PALABRAS: Record<number, [hombre: string, mujer: string]> = {
  1: ["papá", "mamá"],
  2: ["abuelo", "abuela"],
  3: ["bisabuelo", "bisabuela"],
  4: ["tatarabuelo", "tatarabuela"],
  5: ["trastatarabuelo", "trastatarabuela"],
};

/** Cómo se llama quien está a `distancia` generaciones sobre alguien: 2 = abuelo o abuela. */
export function palabraDeParentesco(distancia: number, sexo: Sexo): string {
  if (distancia < 1) return "";
  const fija = PALABRAS[distancia];
  if (fija) return fija[sexo === "f" ? 1 : 0];
  return `${sexo === "f" ? "antepasada" : "antepasado"} de ${distancia} generaciones atrás`;
}

/** Desde la persona de la historia: "la abuela de Luis Humberto". Sin lazo que decir (es ella misma o su pareja): null. */
export function parentescoNeutral(pariente: Pariente, deQuien: string): string | null {
  if (pariente.gen < 1) return null;
  return `${pariente.sexo === "f" ? "la" : "el"} ${palabraDeParentesco(pariente.gen, pariente.sexo)} de ${deQuien}`;
}
