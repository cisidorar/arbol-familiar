// Piezas compartidas por las páginas de la historia.

import Link from "next/link";
import { ViewTransition } from "react";
import Espera from "./Espera";
import { ATRAS, VOLVER } from "./Paso";
import { RESPALDOS, type Capitulo, type Respaldo } from "@/lib/historias/tipos";

/** Dónde va la lectura. Cada año lleva a su capítulo; "actual" es el que se está leyendo. */
export function LineaDeAnios({ base, capitulos, actual }: { base: string; capitulos: Capitulo[]; actual: string | null }) {
  const aqui = capitulos.findIndex((c) => c.anio === actual);
  return (
    <nav className="historia-linea" aria-label="Capítulos, del más reciente al más antiguo">
      <ol
        // Con muchos capítulos, en el teléfono van en dos filas de cuatro: todos a la vista, sin desplazar.
        className={
          capitulos.length > 6
            ? `grid ${capitulos.length > 8 ? "grid-cols-5" : "grid-cols-4"} justify-items-start gap-x-0.5 gap-y-1 sm:flex sm:flex-wrap sm:items-center sm:gap-1`
            : "flex items-center justify-between gap-0.5 sm:justify-start sm:gap-1"
        }
      >
        {capitulos.map((c, i) => {
          const here = c.anio === actual;
          const enlace = (
            <Link
              href={`${base}/${c.anio}`}
              transitionTypes={i > aqui ? ATRAS : VOLVER}
              aria-current={here ? "step" : undefined}
              className={`relative inline-flex min-h-11 items-center rounded-full font-maquina ${
                here ? "bg-burdeos px-2.5 text-[1.125rem] text-white sm:px-3.5 sm:text-[1.25rem]" : "px-1 text-base text-gris underline decoration-line decoration-2 underline-offset-4 hover:text-ink hover:decoration-ink sm:px-3"
              }`}
            >
              {c.anio}
              {!here && <Espera />}
            </Link>
          );
          return (
            <li key={c.anio} className="flex items-center gap-1">
              {/* La marca del año actual viaja por la línea hasta el siguiente. */}
              {here ? (
                <ViewTransition name="historia-pildora" share="historia-pildora" default="none">
                  {enlace}
                </ViewTransition>
              ) : (
                enlace
              )}
              {/* Con tantos años, en la portada pasan a una segunda fila: sin rayas sueltas al final de la primera. */}
              {i < capitulos.length - 1 && capitulos.length <= 8 && <span aria-hidden="true" className="hidden h-0.5 w-6 bg-line sm:block" />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** De dónde viene lo que se acaba de leer: siempre con palabras. */
export function Etiqueta({ de }: { de: Respaldo }) {
  const estilo: Record<Respaldo, string> = {
    acta: "border-parra text-parra",
    indice: "border-ink text-ink",
    relato: "border-burdeos text-burdeos",
    confirmar: "border-teja text-ink",
    "sin-fuente": "border-gris text-gris",
  };
  return (
    <span title={RESPALDOS[de].explica} className={`ml-2 inline-block whitespace-nowrap rounded-full border-2 bg-white px-2.5 align-baseline text-base font-bold leading-snug ${estilo[de]}`}>
      {RESPALDOS[de].nombre}
    </span>
  );
}
