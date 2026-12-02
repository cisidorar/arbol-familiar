"use client";

// Lo que cada persona dijo de sí ("soy bisnieta") se guarda en su propio navegador: sin cuenta, sin servidor.
// Vale por grupo de historias (Luis Humberto y Juana comparten el suyo). Si el navegador no deja guardar, no pasa nada:
// el texto sigue hablando desde la persona de la historia.

import { useSyncExternalStore } from "react";
import { OTRA_RELACION, type Elegido } from "@/lib/historias/parentesco-generico";

const CLAVE = "azb-parentesco";
const EVENTO = "azb-parentesco-cambio";

function leerTodo(): string {
  try {
    return window.localStorage.getItem(CLAVE) ?? "";
  } catch {
    return "";
  }
}

function suscribir(avisar: () => void) {
  window.addEventListener(EVENTO, avisar);
  window.addEventListener("storage", avisar);
  return () => {
    window.removeEventListener(EVENTO, avisar);
    window.removeEventListener("storage", avisar);
  };
}

function interpretar(texto: string, grupo: string): Elegido | null {
  try {
    const valor = (JSON.parse(texto || "{}") as Record<string, unknown>)[grupo];
    if (valor === OTRA_RELACION) return OTRA_RELACION;
    return typeof valor === "number" && Number.isInteger(valor) && valor >= 1 && valor <= 9 ? valor : null;
  } catch {
    return null;
  }
}

/** Lo elegido para este grupo, o null (también en el servidor y en el primer pintado: así no hay desajuste). */
export function useElegido(grupo: string): Elegido | null {
  const texto = useSyncExternalStore(suscribir, leerTodo, () => "");
  return interpretar(texto, grupo);
}

export function guardarElegido(grupo: string, valor: Elegido) {
  try {
    const todo = JSON.parse(leerTodo() || "{}") as Record<string, unknown>;
    window.localStorage.setItem(CLAVE, JSON.stringify({ ...todo, [grupo]: valor }));
  } catch {
    // Sin dónde guardar: se avisa igual para que esta página se actualice.
  }
  window.dispatchEvent(new Event(EVENTO));
}
