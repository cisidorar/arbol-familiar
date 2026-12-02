"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ATRAS, VOLVER } from "./Paso";

/** Si ya se leyó una página de las historias en esta visita, la siguiente llegó por un toque (no es la primera carga). */
let yaHuboPagina = false;

/**
 * Lo que pasa a nivel de página al leer una historia:
 * - En el computador, las flechas del teclado pasan de capítulo (para leer en grupo).
 * - Los dos capítulos vecinos se piden de antemano, aunque sus botones estén abajo, fuera de la vista.
 * - Al cambiar de página el foco pasa al título: sin eso, quien navega con teclado o lector de pantalla se
 *   queda en un botón que ya no existe.
 */
export default function Teclas({ izquierda, derecha }: { izquierda: string | null; derecha: string | null }) {
  const router = useRouter();
  useEffect(() => {
    if (yaHuboPagina) document.querySelector<HTMLElement>("main h1")?.focus({ preventScroll: true });
    // Después de un instante: en desarrollo React corre este efecto dos veces y la segunda parecería navegación.
    const id = setTimeout(() => (yaHuboPagina = true), 0);
    return () => clearTimeout(id);
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.defaultPrevented) return;
      // Escribiendo en un campo o con un acta abierta, las flechas son para eso.
      if ((e.target as HTMLElement | null)?.closest?.("input, textarea, select") || document.querySelector("[role='dialog']")) return;
      const to = e.key === "ArrowLeft" ? izquierda : e.key === "ArrowRight" ? derecha : null;
      if (to) router.push(to, { transitionTypes: e.key === "ArrowLeft" ? VOLVER : ATRAS });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [izquierda, derecha, router]);
  return (
    <>
      {[izquierda, derecha].map((to) => to && <Link key={to} href={to} prefetch tabIndex={-1} aria-hidden="true" className="sr-only">.</Link>)}
    </>
  );
}
