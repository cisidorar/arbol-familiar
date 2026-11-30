"use client";

import { useEffect, useState } from "react";

/** El último año que se mostró. Solo cambia en el navegador (los efectos no corren en el servidor). */
let anterior: number | null = null;
const DURACION = 700;

/**
 * El año grande del capítulo. Al pasar de uno a otro cuenta los años que hay entre medio, para sentir cuánto tiempo
 * se retrocede. Con "reducir movimiento", o al entrar directo, muestra el año sin contar. Los lectores de pantalla
 * oyen solo el año final.
 */
export default function AnioViaje({ anio }: { anio: number }) {
  const [desde] = useState(() => anterior);
  const [visto, setVisto] = useState(desde ?? anio);

  useEffect(() => {
    anterior = anio;
    const quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (desde == null || desde === anio || quieto) {
      const id = requestAnimationFrame(() => setVisto(anio));
      return () => cancelAnimationFrame(id);
    }
    let id = 0;
    const inicio = performance.now();
    const paso = (ahora: number) => {
      const t = Math.min(1, (ahora - inicio) / DURACION);
      // Parte rápido y frena al llegar.
      setVisto(Math.round(desde + (anio - desde) * (1 - (1 - t) ** 3)));
      if (t < 1) id = requestAnimationFrame(paso);
    };
    id = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(id);
  }, [anio, desde]);

  return (
    <>
      <span className="sr-only">{anio}</span>
      <span aria-hidden="true" className="tabular-nums">
        {visto}
      </span>
    </>
  );
}
