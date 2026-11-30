"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ATRAS, VOLVER } from "./Paso";

/** En el computador, las flechas del teclado pasan de capítulo (para leer en grupo). */
export default function Teclas({ izquierda, derecha }: { izquierda: string | null; derecha: string | null }) {
  const router = useRouter();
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
  return null;
}
