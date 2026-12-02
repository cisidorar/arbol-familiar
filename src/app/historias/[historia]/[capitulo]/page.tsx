import type { Metadata } from "next";
import type { Capitulo } from "@/lib/historias/tipos";
import Link from "next/link";
import { notFound } from "next/navigation";
import HistoriasHeader from "@/components/HistoriasHeader";
import FotosActas from "@/components/FotosActas";
import ActaLeida from "../../ActaLeida";
import ActaViva from "../../ActaViva";
import Teclas from "../../Teclas";
import AnioViaje from "../../AnioViaje";
import Espera from "../../Espera";
import Paso, { ATRAS, VOLVER } from "../../Paso";
import Precargar from "../../Precargar";
import { Etiqueta, LineaDeAnios } from "../../partes";
import { canEdit } from "@/lib/auth/roles";
import { getSessionOptional } from "@/lib/auth/session";
import { getPool } from "@/lib/db/pool";
import { getFamilyChartData } from "@/lib/data/tree";
import { getLinkedPersonId } from "@/lib/data/users";
import { capituloDe, historiaLista } from "@/lib/historias";
import { ACTAS_PUBLICAS } from "@/lib/historias/actas-publicas";
import { parentescoCon } from "@/lib/historias/parentesco";
import { parentescoNeutral } from "@/lib/historias/parentesco-generico";
import { FICHA_PHOTO_PREFIX, photoVisibleSql } from "@/lib/privacy";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ historia: string; capitulo: string }> };
type Foto = { id: string; original_url: string; title: string; transcription: string | null; source_url: string | null };

/** La imagen que se mira de cerca (acta o mapa) junto a su relato; sin imagen, queda solo el relato. */
function bloque(con: Pick<Capitulo, "acta" | "mapa">, photo: Foto | undefined, relato: React.ReactNode, conCuenta: boolean) {
  // Con cuenta, la foto sale de la base (con la regla de personas vivas); sin cuenta, del archivo publicado del sitio.
  // Así los acercamientos se ven igual para todos y las historias siguen enteras aunque la base se apague.
  if (con.acta) {
    const src = conCuenta ? photo?.original_url : ACTAS_PUBLICAS[con.acta.fotoId];
    if (src) {
      const pie = con.acta.aclarar ? "La imagen se muestra con más contraste para que se vea la letra. " : "";
      return <ActaViva src={src} lamina={con.acta} relato={relato} pie={<p>{pie}La lectura se hizo desde la foto y falta que una persona la revise.</p>} />;
    }
    // Un acta cuya imagen no está publicada se cuenta con palabras.
    if (!conCuenta) return <ActaLeida lamina={con.acta} relato={relato} pie={con.acta.aclarar ? "La foto original es de tinta tenue." : undefined} />;
  }
  if (con.mapa) {
    return (
      <ActaViva
        src={con.mapa.src}
        lamina={con.mapa}
        tipo="mapa"
        relato={relato}
        pie={
          <>
            <p>{con.mapa.aviso}</p>
            <a href={con.mapa.fuente.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-bold text-ink underline decoration-2 underline-offset-4 hover:text-teja">
              {con.mapa.fuente.nombre} ↗
            </a>
          </>
        }
      />
    );
  }
  return (
    <div className="max-w-3xl">
      {relato}
      {con.acta && <p className="zb-texto mt-5 rounded-2xl border-2 border-line bg-white p-5">No encontramos la foto de esta acta, o tu cuenta no puede verla.</p>}
    </div>
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { historia, capitulo } = await params;
  const h = historiaLista(historia);
  const c = h?.capitulos[capituloDe(h, capitulo)];
  return { title: `${c ? `${c.anio}: ${c.titulo}` : "Historias de la familia"} · Archivo Zamora Balcázar` };
}

export default async function CapituloPage({ params }: Props) {
  const session = await getSessionOptional();
  const route = await params;
  const historia = historiaLista(route.historia);
  const i = historia ? capituloDe(historia, route.capitulo) : -1;
  if (!historia || i < 0) notFound();
  const capitulos = historia.capitulos;
  const capitulo = capitulos[i];
  const base = `/historias/${historia.slug}`;
  const otra = capitulo.otra ? historiaLista(capitulo.otra) : null;
  const fotoIds = [capitulo.acta?.fotoId, capitulo.ademas?.acta?.fotoId].filter((x): x is string => Boolean(x));
  // Sin cuenta no se toca la base de datos: ni árbol, ni fotos, ni quién es quien lee.
  const [people, selfId, fotos] = session
    ? await Promise.all([
        getFamilyChartData(session.treeId),
        getLinkedPersonId(session.user.id),
        fotoIds.length
          ? getPool()
              .query(
                `select m.id, m.original_url, m.title, m.transcription, m.source_url from media m where m.id = any($1::uuid[]) and m.tree_id = $2 and ${photoVisibleSql(canEdit(session.role))}`,
                [fotoIds, session.treeId],
              )
              .then((r) => r.rows as Foto[])
          : Promise.resolve([] as Foto[]),
      ])
    : [[], null, [] as Foto[]];
  const photo = fotos.find((f) => f.id === capitulo.acta?.fotoId);
  const photo2 = fotos.find((f) => f.id === capitulo.ademas?.acta?.fotoId);
  const documentos = [photo, photo2].filter((f): f is Foto => Boolean(f));
  // El parentesco se dice siempre desde quien está leyendo; si no hay un lazo claro, no se dice.
  const kinText = session ? parentescoCon(selfId, capitulo.persona.id, people) : null;
  const pariente = historia.parientes?.[capitulo.persona.id];
  const lazo = pariente ? parentescoNeutral(pariente, historia.persona.nombre) : null;
  const neutral = lazo ? `${capitulo.persona.nombre} es ${lazo}.` : null;

  // Se lee hacia atrás en el tiempo: "seguir" va al capítulo más antiguo.
  const newer = i > 0 ? capitulos[i - 1] : null;
  const older = i < capitulos.length - 1 ? capitulos[i + 1] : null;
  const backHref = newer ? `${base}/${newer.anio}` : base;
  const nextHref = older ? `${base}/${older.anio}` : `${base}/final`;

  const relato = (
    <>
      <h1 tabIndex={-1} className="font-slab text-[2.25rem] font-bold leading-[1.1] outline-none sm:text-5xl lg:text-[2.75rem]">
        <span className="block font-maquina text-[3.5rem] font-normal leading-none text-burdeos sm:text-7xl">
          <AnioViaje anio={Number(capitulo.anio)} />
        </span>
        <span className="mt-2 block text-balance">{capitulo.titulo}</span>
      </h1>
      {/* Con cuenta y un lazo conocido en el árbol, desde quien lee ("tu bisabuela"); en los demás casos, desde la persona
          de la historia ("la abuela de Luis Humberto"): igual para todos, sin preguntar nada. */}
      {(kinText ? `${capitulo.persona.nombre} es ${kinText}.` : neutral) && (
        <p className="mt-3 text-[1.25rem] font-bold text-burdeos">{kinText ? `${capitulo.persona.nombre} es ${kinText}.` : neutral}</p>
      )}
      {capitulo.relato.map((p) => (
        <p key={p.texto} className="mt-3 text-[1.125rem] leading-relaxed">
          {p.texto}
          {p.respaldo && <Etiqueta de={p.respaldo} />}
        </p>
      ))}
    </>
  );

  // La imagen del capítulo anterior en el tiempo, que es el que sigue al leer.
  const siguienteImagen = older?.mapa?.src ?? (older?.acta ? (session ? `${FICHA_PHOTO_PREFIX}${older.acta.fotoId}` : (ACTAS_PUBLICAS[older.acta.fotoId] ?? null)) : null);

  return (
    <Paso key={capitulo.anio}>
      <div className="historia-pagina zb album min-h-screen text-ink [color-scheme:light]">
        <HistoriasHeader conCuenta={Boolean(session)} />
        <main className="mx-auto max-w-[88rem] px-4 py-6 sm:px-6 lg:py-10">
          <p className="zb-apoyo font-bold">
            <Link href={base} className="inline-flex min-h-11 items-center underline decoration-2 underline-offset-4 hover:text-teja">
              La historia de {historia.persona.nombre}
            </Link>
          </p>
          <LineaDeAnios base={base} capitulos={capitulos} actual={capitulo.anio} />
          {/* Los vecinos, siempre a la vista: se pasa de capítulo sin bajar, y al estar visibles la página los pide completos de antemano. */}
          <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 sm:justify-start sm:gap-x-6">
            <Link href={backHref} prefetch transitionTypes={VOLVER} className="relative inline-flex min-h-11 items-center text-[1.0625rem] font-bold underline decoration-2 underline-offset-4 hover:text-teja">
              ← {newer ? newer.anio : "Al comienzo"}
              <Espera />
            </Link>
            <Link href={nextHref} prefetch transitionTypes={ATRAS} className="relative inline-flex min-h-11 items-center text-[1.0625rem] font-bold underline decoration-2 underline-offset-4 hover:text-teja">
              {older ? `Más atrás: ${older.anio}` : "Terminar"} →
              <Espera />
            </Link>
          </div>
          <Teclas izquierda={backHref} derecha={nextHref} />
          {siguienteImagen && <Precargar src={siguienteImagen} />}

          <div className="mt-5">{bloque(capitulo, photo, relato, Boolean(session))}</div>

          {capitulo.ademas && (
            <section className="mt-12 border-t-2 border-line pt-8" aria-label={capitulo.ademas.titulo}>
              {bloque(
                capitulo.ademas,
                photo2,
                <>
                  <h2 className="al-titulo al-regla">{capitulo.ademas.titulo}</h2>
                  {capitulo.ademas.texto.map((p) => (
                    <p key={p.texto} className="mt-3 text-[1.125rem] leading-relaxed">
                      {p.texto}
                      {p.respaldo && <Etiqueta de={p.respaldo} />}
                    </p>
                  ))}
                </>,
                Boolean(session),
              )}
            </section>
          )}

          {capitulo.noCalza && (
            <section className="mt-10 max-w-4xl" aria-label={capitulo.noCalza.pregunta}>
              <h2 className="al-titulo al-regla">{capitulo.noCalza.pregunta}</h2>
              <ul className="mt-5 grid grid-cols-2 gap-3 sm:gap-5">
                {capitulo.noCalza.datos.map((d) => (
                  <li key={d.anio} className="rounded-2xl border-2 border-ink bg-white p-4 sm:p-5">
                    <p className="font-maquina text-[1.5rem] leading-tight text-burdeos sm:text-[2.25rem]">{d.anio}</p>
                    <p className="mt-2 text-[1.125rem] leading-snug">{d.texto}</p>
                  </li>
                ))}
              </ul>
              <p className="zb-texto mt-4">
                {capitulo.noCalza.cierre}
                <Etiqueta de="confirmar" />
              </p>
            </section>
          )}

          {/* Donde dos historias se cruzan (un matrimonio), se puede pasar a la otra. */}
          {otra && (
            <p className="mt-10">
              <Link href={`/historias/${otra.slug}`} className="al-mueve inline-flex min-h-14 items-center rounded-full border-2 border-burdeos bg-white px-6 text-[1.125rem] font-bold text-burdeos hover:bg-adobe-2">
                Conoce también la historia de {otra.persona.nombre} →
              </Link>
            </p>
          )}

          <div className="mt-10 grid items-start gap-8 lg:grid-cols-2">
            {capitulo.contexto && (
              <details className="group rounded-2xl border-2 border-line bg-white">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-5 text-[1.25rem] font-bold [&::-webkit-details-marker]:hidden">
                  Mientras tanto en Chile
                  <span className="text-base underline decoration-2 underline-offset-4">
                    <span className="group-open:hidden">Ver</span>
                    <span className="hidden group-open:inline">Cerrar</span>
                  </span>
                </summary>
                <ul className="al-aparece space-y-4 px-5 pb-5">
                  {capitulo.contexto.map((c) => (
                    <li key={c.texto}>
                      <p className="zb-texto">{c.texto}</p>
                      <p className="flex flex-wrap gap-x-5">
                        {c.fuentes.map((f) => (
                          <a key={f.url} href={f.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-base font-bold underline decoration-2 underline-offset-4 hover:text-teja">
                            {f.nombre} ↗
                          </a>
                        ))}
                      </p>
                    </li>
                  ))}
                  <li className="zb-apoyo">Es contexto de la época: no dice que la familia lo haya vivido así.</li>
                </ul>
              </details>
            )}
            {documentos.length > 0 && (
              <section aria-label="Los documentos">
                <h2 className="text-[1.25rem] font-bold">{documentos.length > 1 ? "Los documentos enteros, con su transcripción" : "El documento entero, con su transcripción"}</h2>
                <FotosActas fotos={documentos} conTitulo />
              </section>
            )}
          </div>

          <nav aria-label="Pasar de capítulo" className="mt-10 grid grid-cols-2 gap-3 border-t-2 border-line pt-5 sm:flex sm:justify-between">
            <Link href={backHref} prefetch transitionTypes={VOLVER} className="al-mueve relative inline-flex min-h-14 items-center justify-center rounded-full border-2 border-ink bg-white px-5 text-center text-[1.125rem] font-bold hover:bg-adobe-2">
              ← {newer ? `Volver a ${newer.anio}` : "Al comienzo"}
              <Espera />
            </Link>
            <Link href={nextHref} prefetch transitionTypes={ATRAS} className="al-mueve relative inline-flex min-h-14 items-center justify-center rounded-full bg-teja px-5 text-center text-[1.125rem] font-bold text-white hover:bg-burdeos">
              {older ? `Más atrás: ${older.anio}` : "Terminar"} →
              <Espera />
            </Link>
          </nav>
          {session && (
            <p className="mt-4">
              <Link href={`/persona/${capitulo.persona.id}`} className="inline-flex min-h-12 items-center text-[1.125rem] font-bold underline decoration-2 underline-offset-4 hover:text-teja">
                Ver la ficha de {capitulo.persona.nombre}
              </Link>
            </p>
          )}
        </main>
      </div>
    </Paso>
  );
}
