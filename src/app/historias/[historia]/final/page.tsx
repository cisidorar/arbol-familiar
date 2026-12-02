import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import HistoriasHeader from "@/components/HistoriasHeader";
import Teclas from "../../Teclas";
import Paso, { VOLVER } from "../../Paso";
import FotoFamiliar from "../../FotoFamiliar";
import { getSessionOptional } from "@/lib/auth/session";
import { HISTORIAS, historiaLista } from "@/lib/historias";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ historia: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const h = historiaLista((await params).historia);
  return { title: h ? `¿Sabes algo más? · La historia de ${h.persona.nombre}` : "Historias de la familia" };
}

/** El cierre: lo que falta saber y cómo contarlo. No guarda nada: abre WhatsApp para que cada quien escriba. */
export default async function FinalPage({ params }: Props) {
  const session = await getSessionOptional();
  const historia = historiaLista((await params).historia);
  if (!historia) notFound();
  const base = `/historias/${historia.slug}`;
  const otras = HISTORIAS.filter((h) => h.estado === "lista" && h.slug !== historia.slug);
  const last = `${base}/${historia.capitulos[historia.capitulos.length - 1].anio}`;
  // El mensaje no lleva datos de nadie: la persona escribe lo suyo y elige a quién mandarlo.
  const message = encodeURIComponent(`Leí la historia de ${historia.persona.nombre} y sé algo más: `);
  return (
    <Paso>
      <div className="historia-pagina zb album min-h-screen text-ink [color-scheme:light]">
        <HistoriasHeader conCuenta={Boolean(session)} />
        <Teclas izquierda={last} derecha={null} />
        <main className={`mx-auto px-4 py-8 sm:px-6 lg:px-12 lg:py-10 ${historia.fotos ? "max-w-[96rem]" : "max-w-3xl"}`}>
          {/* En computador, las fotos y lo que falta saber lado a lado; la foto acompaña mientras se leen las preguntas. */}
          <div className={historia.fotos ? "grid gap-12 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-start" : ""}>
            {historia.fotos && (
              <section className="lg:sticky lg:top-8" aria-label="En fotos">
                <h2 className="font-slab text-[1.5rem] font-bold">En fotos</h2>
                {historia.fotos.map((f) => (
                  <FotoFamiliar key={f.src} foto={f} className="mt-3" />
                ))}
              </section>
            )}
            <div>
              <h1 tabIndex={-1} className="font-slab text-[2.75rem] font-bold leading-[1.05] outline-none sm:text-6xl lg:text-[3.5rem]">¿Sabes algo más?</h1>
              <p className="mt-4 text-[1.25rem] leading-relaxed">
                {historia.final.intro}
              </p>
              <ul className="mt-6 space-y-3">
                {historia.final.preguntas.map((q) => (
                  <li key={q} className="rounded-2xl border-2 border-line bg-white p-4 text-[1.125rem] leading-snug">
                    {q}
                  </li>
                ))}
              </ul>
              <p className="mt-7">
                <a href={`https://wa.me/?text=${message}`} target="_blank" rel="noopener noreferrer" className="al-mueve inline-flex min-h-14 items-center rounded-full bg-teja px-8 text-[1.25rem] font-bold text-white hover:bg-burdeos">
                  Yo sé algo: escribir por WhatsApp ↗
                </a>
              </p>
              <p className="zb-apoyo mt-2">Se abre WhatsApp: tú escribes tu recuerdo y eliges a quién enviarlo. El archivo no guarda nada.</p>
            </div>
          </div>
          {/* Quien termina una historia suele querer otra: la siguiente a un toque, sin pasar por la lista. */}
          {otras.length > 0 && (
            <section className="mt-10" aria-label="Otras historias para leer">
              <h2 className="font-slab text-[1.5rem] font-bold">Sigue con otra historia</h2>
              <ul className="mt-3 space-y-3">
                {otras.map((h) => (
                  <li key={h.slug}>
                    <Link href={`/historias/${h.slug}`} className="al-mueve inline-flex min-h-14 items-center rounded-full border-2 border-burdeos bg-white px-6 text-[1.125rem] font-bold text-burdeos hover:bg-adobe-2">
                      La historia de {h.persona.nombre} →
                    </Link>
                    <span className="zb-apoyo ml-3 align-middle">{h.lugar}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <nav aria-label="Seguir" className="mt-10 flex flex-wrap gap-3 border-t-2 border-line pt-5">
            <Link href={base} transitionTypes={VOLVER} className="inline-flex min-h-12 items-center rounded-full border-2 border-ink bg-white px-6 text-[1.125rem] font-bold hover:bg-adobe-2">
              Leer desde el comienzo
            </Link>
            {session && (
              <Link href={`/persona/${historia.persona.id}`} className="inline-flex min-h-12 items-center rounded-full border-2 border-ink bg-white px-6 text-[1.125rem] font-bold hover:bg-adobe-2">
                Ver la ficha de {historia.persona.nombre}
              </Link>
            )}
            <Link href="/historias" className="inline-flex min-h-12 items-center rounded-full border-2 border-ink bg-white px-6 text-[1.125rem] font-bold hover:bg-adobe-2">
              Todas las historias
            </Link>
          </nav>
        </main>
      </div>
    </Paso>
  );
}
