import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import HistoriasHeader from "@/components/HistoriasHeader";
import Teclas from "../Teclas";
import Paso, { ATRAS } from "../Paso";
import FotoFamiliar from "../FotoFamiliar";
import { Etiqueta, LineaDeAnios } from "../partes";
import { canEdit } from "@/lib/auth/roles";
import { getSessionOptional } from "@/lib/auth/session";
import { datosCambiados, fotosQueFaltan } from "@/lib/data/historias";
import { historiaLista } from "@/lib/historias";
import { RESPALDOS, type Respaldo } from "@/lib/historias/tipos";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ historia: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const h = historiaLista((await params).historia);
  return { title: `${h ? `La historia de ${h.persona.nombre}` : "Historias de la familia"} · Archivo Zamora Balcázar` };
}

/** La portada: qué se va a leer, cómo, y qué significa cada etiqueta. */
export default async function PortadaPage({ params }: Props) {
  // Sin cuenta la página no toca la base de datos: las historias se leen aunque esta no responda.
  const session = await getSessionOptional();
  const historia = historiaLista((await params).historia);
  if (!historia) notFound();
  const base = `/historias/${historia.slug}`;
  const first = `${base}/${historia.capitulos[0].anio}`;
  const foto = historia.retrato;
  // Una foto parada pide una columna angosta; una apaisada, más de la mitad.
  const parada = foto ? foto.imagen.height > foto.imagen.width : false;
  // Solo quien puede editar ve si una ficha cambió después de que se escribió la historia.
  const [cambios, sinFoto] =
    session && canEdit(session.role)
      ? await Promise.all([datosCambiados(historia, session.treeId), fotosQueFaltan(historia, session.treeId)])
      : [[], []];
  return (
    <Paso>
      <div className="historia-pagina zb album min-h-screen text-ink [color-scheme:light]">
        <HistoriasHeader conCuenta={Boolean(session)} />
        <Teclas izquierda={null} derecha={first} />
        <main className="mx-auto max-w-[96rem] px-4 py-8 sm:px-6 lg:px-12 lg:py-10">
          {/* En computador, lo que se va a leer y la cara lado a lado; en el teléfono, primero el texto y "Comenzar". */}
          <div className={foto ? `grid gap-8 lg:items-center lg:gap-12 ${parada ? "lg:grid-cols-[minmax(0,1fr)_28rem]" : "lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]"}` : "max-w-3xl"}>
            <div>
              <p className="zb-apoyo font-bold">
                <Link href="/historias" className="inline-flex min-h-11 items-center underline decoration-2 underline-offset-4 hover:text-teja">
                  Historias de la familia
                </Link>
              </p>
              <h1 tabIndex={-1} className="mt-1 text-balance font-slab text-[2.75rem] font-bold leading-[1.05] outline-none sm:text-6xl lg:text-[3.5rem] xl:text-[4.25rem]">{historia.pregunta}</h1>
              <p className="mt-4 text-[1.25rem] leading-relaxed">{historia.bajada}</p>
              <div className="mt-6">
                <LineaDeAnios base={base} capitulos={historia.capitulos} actual={null} />
            </div>
            <p className="mt-6">
            <Link href={first} prefetch transitionTypes={ATRAS} className="al-mueve inline-flex min-h-14 items-center rounded-full border-4 border-burdeos bg-teja px-10 text-[1.25rem] font-bold text-adobe hover:bg-burdeos">
              Comenzar →
            </Link>
          </p>
          </div>
          {foto && <FotoFamiliar foto={foto} className={parada ? "mx-auto w-full max-w-sm lg:mx-0" : "w-full"} />}
          </div>

          {sinFoto.length > 0 && (
            <section aria-label="Fotos que faltan" className="mt-8 rounded-2xl border-2 border-teja bg-white p-5">
              <h2 className="font-slab text-[1.25rem] font-bold">Falta una foto en esta historia</h2>
              <p className="zb-texto mt-2">
                El capítulo de {sinFoto.join(" y ")} usaba una foto que ya no está en el archivo. Si subiste otra, hay que cambiarla en la historia.
              </p>
              <p className="zb-apoyo mt-2">Este aviso solo lo ven quienes pueden editar.</p>
            </section>
          )}

          {cambios.length > 0 && (
            <section aria-label="Datos que cambiaron" className="mt-8 rounded-2xl border-2 border-teja bg-white p-5">
              <h2 className="font-slab text-[1.25rem] font-bold">Revisa esta historia: cambiaron datos en las fichas</h2>
              <ul className="mt-2 space-y-1">
                {cambios.map((c) => (
                  <li key={c.que} className="zb-texto">
                    <Link href={`/persona/${c.personaId}`} className="inline-flex min-h-11 items-center font-bold underline decoration-2 underline-offset-4 hover:text-teja">
                      {c.que}
                    </Link>
                    : la historia se escribió con {c.antes}; la ficha ahora dice {c.ahora}.
                  </li>
                ))}
              </ul>
              <p className="zb-apoyo mt-2">Este aviso solo lo ven quienes pueden editar.</p>
            </section>
          )}

          <div className={`mt-10 grid gap-10 lg:mt-14 lg:items-start lg:gap-12 ${historia.quienes ? "lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]" : ""}`}>
            {historia.quienes && (
              <section aria-label="Quién es quién">
                <h2 className="font-slab text-[1.5rem] font-bold">Quién es quién</h2>
                {/* De los mayores a la persona de la historia, unidos por una línea. */}
                <ol className="mt-3">
                  {historia.quienes.map((q, n) => (
                    <li key={q.nombres} className="relative flex gap-4 pb-4 last:pb-0">
                      <span aria-hidden="true" className="relative flex w-5 shrink-0 justify-center">
                        {n < historia.quienes!.length - 1 && <span className="absolute -bottom-4 top-3 w-0.5 bg-parra" />}
                        <span className="relative mt-1.5 h-3.5 w-3.5 rounded-full border-[3px] border-parra bg-white" />
                      </span>
                      <p className="text-[1.125rem] leading-snug">
                        <span className="font-slab text-[1.25rem] font-bold">{q.nombres}</span>
                        <span className="text-gris"> · {q.quien}</span>
                      </p>
                    </li>
                  ))}
                </ol>
              </section>
            )}

            <section className="rounded-2xl border-2 border-line bg-white p-5 lg:p-6" aria-label="Cómo saber si algo está probado">
              <h2 className="font-slab text-[1.5rem] font-bold">Cómo saber si algo está probado</h2>
              <ul className={historia.quienes ? "mt-3 space-y-3" : "mt-3 grid gap-x-10 gap-y-3 lg:grid-cols-2"}>
                {(Object.keys(RESPALDOS) as Respaldo[]).map((r) => (
                  <li key={r} className="zb-texto">
                    <span className="-ml-2">
                      <Etiqueta de={r} />
                    </span>{" "}
                    {RESPALDOS[r].explica}
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </main>
      </div>
    </Paso>
  );
}
