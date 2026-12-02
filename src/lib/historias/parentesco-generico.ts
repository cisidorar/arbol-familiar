// El parentesco para quien lee sin cuenta. Sin saber quién es, el texto habla desde la persona de la historia
// ("la abuela de Luis Humberto"). Si la persona cuenta cómo es ella (nieta, bisnieto…), el texto pasa a "tu bisabuela".
// Todo se calcula con generaciones: no hace falta el árbol ni la base de datos.

import type { Pariente, Sexo } from "./tipos";

/** Cuántas generaciones hay entre quien lee y la persona de la historia (1 = hija o hijo). */
export const OPCIONES_LECTOR: { valor: number; etiqueta: string }[] = [
  { valor: 1, etiqueta: "Hijo o hija" },
  { valor: 2, etiqueta: "Nieto o nieta" },
  { valor: 3, etiqueta: "Bisnieto o bisnieta" },
  { valor: 4, etiqueta: "Tataranieto o tataranieta" },
];

/** "Otra relación" (prima, sobrina, amiga…) o quien prefiere no decirlo: el texto sigue hablando desde la persona de la historia. */
export const OTRA_RELACION = "otro";
export type Elegido = number | typeof OTRA_RELACION;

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

/** Desde quien lee: "tu bisabuela". `lector` son las generaciones que la separan de la persona de la historia. */
export function parentescoPersonal(lector: number, pariente: Pariente): string {
  return `tu ${palabraDeParentesco(lector + pariente.gen, pariente.sexo)}`;
}

/** Desde la persona de la historia: "la abuela de Luis Humberto". Sin lazo que decir (es ella misma o su pareja): null. */
export function parentescoNeutral(pariente: Pariente, deQuien: string): string | null {
  if (pariente.gen < 1) return null;
  return `${pariente.sexo === "f" ? "la" : "el"} ${palabraDeParentesco(pariente.gen, pariente.sexo)} de ${deQuien}`;
}

/** La frase que va bajo el título de un capítulo, o null si no hay nada que decir. */
export function fraseDeParentesco(args: { nombre: string; pariente: Pariente | undefined; elegido: Elegido | null; deQuien: string }): string | null {
  const { nombre, pariente, elegido, deQuien } = args;
  if (!pariente) return null;
  if (typeof elegido === "number") return `${nombre} es ${parentescoPersonal(elegido, pariente)}.`;
  const neutral = parentescoNeutral(pariente, deQuien);
  return neutral ? `${nombre} es ${neutral}.` : null;
}
