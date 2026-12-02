"use client";

import { OPCIONES_LECTOR, OTRA_RELACION, type Elegido } from "@/lib/historias/parentesco-generico";
import { guardarElegido, useElegido } from "./parentesco-elegido";

const OPCIONES: { valor: Elegido; etiqueta: string }[] = [...OPCIONES_LECTOR, { valor: OTRA_RELACION, etiqueta: "Otra relación, o prefiero no decirlo" }];

/**
 * «¿Cómo eres tú de…?» Para quien lee sin cuenta: una respuesta de un toque y los capítulos pasan de «la abuela de Luis
 * Humberto» a «tu bisabuela». Es opcional y se guarda solo en este aparato. Es un grupo de opciones con teclado
 * (flechas) y cada una mide 48 px o más; lo elegido lleva una marca, no solo color.
 */
export default function QuienEres({ grupo, nombres, persona }: { grupo: string; nombres: string; persona: string }) {
  const elegido = useElegido(grupo);
  return (
    <section id="parentesco" aria-labelledby="quien-eres" className="mt-10 scroll-mt-6 rounded-2xl border-2 border-line bg-white p-5">
      <h2 id="quien-eres" className="font-slab text-[1.5rem] font-bold">¿Cómo eres tú de {nombres}?</h2>
      <p className="zb-texto mt-2">
        Si nos cuentas, en cada capítulo leerás «tu bisabuela» en vez de «la abuela de {persona}». No pedimos tu nombre ni una cuenta: queda solo en este aparato.
      </p>
      <fieldset className="mt-4">
        <legend className="sr-only">Tu parentesco con {nombres}</legend>
        <div className="flex flex-wrap gap-3">
          {OPCIONES.map((o) => {
            const on = elegido === o.valor;
            return (
              <label key={String(o.valor)} className="cursor-pointer">
                <input type="radio" name={`parentesco-${grupo}`} value={String(o.valor)} checked={on} onChange={() => guardarElegido(grupo, o.valor)} className="peer sr-only" />
                <span
                  className={`al-mueve inline-flex min-h-12 items-center rounded-full border-2 px-5 text-[1.0625rem] font-bold peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink ${
                    on ? "border-burdeos bg-burdeos text-white" : "border-ink bg-white text-ink hover:bg-adobe-2"
                  }`}
                >
                  {on && <span aria-hidden="true" className="mr-2">✓</span>}
                  {o.etiqueta}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>
      <p className="zb-apoyo mt-3" role="status" aria-live="polite">
        {elegido === null ? "Es opcional." : elegido === OTRA_RELACION ? "Listo: los capítulos hablarán desde la persona de la historia." : "Listo: los capítulos hablarán de tú."}
      </p>
    </section>
  );
}
