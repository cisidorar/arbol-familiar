"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { zoomFor, type Size } from "@/lib/historias/zoom";
import type { Lamina } from "@/lib/historias/tipos";

const PALABRAS = {
  acta: {
    grupo: "Mirar de cerca una parte del acta",
    entera: "Ver el acta completa",
    inicio: "Esta es el acta completa. Toca un botón para mirar de cerca una parte.",
    dice: "En el acta dice:",
    rota: "No se pudo cargar la foto del acta. Recarga la página.",
  },
  mapa: {
    grupo: "Mirar de cerca una parte del mapa",
    entera: "Ver el mapa completo",
    inicio: "Este es el mapa completo. Toca un botón para mirar de cerca una parte.",
    dice: "En el mapa se lee:",
    rota: "No se pudo cargar el mapa. Recarga la página.",
  },
};

/**
 * El acta (o el mapa) que se acerca a la parte elegida. El avance lo decide quien lee: nada se mueve solo. En computador el
 * acta va a la derecha del relato; en el teléfono, entre el relato y los botones, para ver el cambio al tocarlos.
 */
export default function ActaViva({
  src,
  lamina,
  relato,
  tipo = "acta",
  pie,
}: {
  src: string;
  lamina: Lamina;
  relato: React.ReactNode;
  tipo?: keyof typeof PALABRAS;
  /** Lo que va siempre bajo la imagen: cómo se leyó el acta, o de dónde salió el mapa. */
  pie: React.ReactNode;
}) {
  const { imagen, detalles, descripcion } = lamina;
  const palabras = PALABRAS[tipo];
  const [elegido, setElegido] = useState<string | null>(null);
  const [marco, setMarco] = useState<Size>({ width: 0, height: 0 });
  const [rota, setRota] = useState(false);
  // El movimiento vale solo para los acercamientos: se activa cuando la imagen ya está en su sitio.
  const [animar, setAnimar] = useState(false);
  const marcoRef = useRef<HTMLDivElement>(null);
  const explicacionRef = useRef<HTMLDivElement>(null);
  const actual = detalles.find((d) => d.clave === elegido) ?? null;

  // Antes de pintar, para que al cambiar de capítulo la imagen aparezca ya centrada.
  useLayoutEffect(() => {
    const el = marcoRef.current;
    if (!el) return;
    const medir = () => setMarco({ width: el.clientWidth, height: el.clientHeight });
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const medido = marco.width > 0;
  useEffect(() => {
    if (!medido) return;
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setAnimar(true)));
    return () => cancelAnimationFrame(id);
  }, [medido]);

  // En el teléfono la explicación va bajo los botones y, según dónde se esté leyendo, podía quedar fuera de la pantalla
  // (había que bajar para leer lo que se acababa de acercar). Al elegir una parte se sube solo lo justo para ver el acta
  // y su texto a la vez: nunca más de lo que deja el acta a la vista, y sin animar con "reducir movimiento".
  useEffect(() => {
    if (!elegido || window.matchMedia("(min-width: 1024px)").matches) return;
    const id = requestAnimationFrame(() => {
      const el = marcoRef.current;
      const texto = explicacionRef.current;
      if (!el || !texto) return;
      const falta = texto.getBoundingClientRect().bottom - (window.innerHeight - 12);
      const margen = el.getBoundingClientRect().top - 12;
      const mover = Math.min(falta, margen);
      if (mover > 8) window.scrollBy({ top: mover, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    });
    return () => cancelAnimationFrame(id);
  }, [elegido]);

  const vista = zoomFor(marco, imagen, actual?.zona ?? null);

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:gap-x-10">
      <div className="order-1 lg:col-start-1 lg:row-start-1">{relato}</div>

      {/* En computador, el acta y su explicación van juntas y se quedan a la vista al bajar a los botones. En el
          teléfono este contenedor no existe para la grilla: el orden es acta, botones y explicación. */}
      <div className="contents lg:sticky lg:top-4 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:flex lg:flex-col lg:gap-4 lg:self-start">
      <figure className="order-2">
        <div
          ref={marcoRef}
          className="relative h-[17rem] overflow-hidden rounded-2xl border-2 border-ink bg-[#14110f] sm:h-[24rem] lg:h-[min(30rem,52vh)]"
        >
          {rota ? (
            <p className="zb-texto p-6 text-white">{palabras.rota}</p>
          ) : (
            <div
              className={`absolute left-0 top-0 w-full origin-top-left ${animar ? "historia-lamina" : ""} ${medido ? "" : "invisible"}`}
              style={{ transform: `translate(${vista.x}px, ${vista.y}px) scale(${vista.scale})` }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt={descripcion} width={imagen.width} height={imagen.height} className={`block h-auto w-full select-none ${lamina.aclarar ? "brightness-95 contrast-[1.7]" : ""}`} onError={() => setRota(true)} />
              {actual && (
                <span
                  key={actual.clave}
                  aria-hidden="true"
                  className="historia-marca pointer-events-none absolute rounded-[2px]"
                  style={{
                    left: `${actual.zona.x * 100}%`,
                    top: `${actual.zona.y * 100}%`,
                    width: `${actual.zona.w * 100}%`,
                    height: `${actual.zona.h * 100}%`,
                    // El borde no crece con el acercamiento.
                    outline: `${3 / vista.scale}px solid var(--color-trigo)`,
                    boxShadow: `0 0 0 ${2000 / vista.scale}px rgb(20 17 15 / 0.45)`,
                  }}
                />
              )}
            </div>
          )}
        </div>
      </figure>

      <div ref={explicacionRef} className="order-4 min-h-[6.5rem]" aria-live="polite">
        {actual ? (
          <div key={actual.clave} className="historia-aparece">
            <p className="text-[1.25rem] leading-snug">{actual.texto}</p>
            <p className="zb-apoyo mt-1.5">
              {palabras.dice} <span className="italic text-ink">«{actual.escrito}»</span>
            </p>
          </div>
        ) : (
          <p className="zb-texto text-gris">{palabras.inicio}</p>
        )}
      </div>

      <div className="zb-apoyo order-5">{pie}</div>
      </div>

      <div className="order-3 lg:col-start-1 lg:row-start-2">
        <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-1" role="group" aria-label={palabras.grupo}>
          {detalles.map((d) => (
            <button
              key={d.clave}
              type="button"
              aria-pressed={elegido === d.clave}
              onClick={() => setElegido(elegido === d.clave ? null : d.clave)}
              className={`al-mueve min-h-14 rounded-2xl border-2 px-3.5 py-2 text-left text-lg font-bold leading-snug lg:min-h-12 lg:rounded-full lg:px-5 ${
                elegido === d.clave ? "border-burdeos bg-burdeos text-white" : "border-ink bg-white text-ink hover:bg-adobe-2"
              }`}
            >
              {d.boton}
            </button>
          ))}
          {elegido && (
            <button type="button" onClick={() => setElegido(null)} className="col-span-2 min-h-12 px-3 text-left text-[1.125rem] font-bold underline decoration-2 underline-offset-4 lg:col-span-1">
              {palabras.entera}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
