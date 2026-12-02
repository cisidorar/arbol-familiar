// Inicio abierto del archivo: lo que ve quien llega sin haber iniciado sesión. Las historias van primero (son lo que
// cualquiera puede leer); el archivo completo, con el árbol y las fichas, es solo para la familia con invitación.
// No toca la base de datos: todo sale de los textos de las historias, así que sigue funcionando aunque ella se pause.

import Link from "next/link";
import SiteBrand, { BRAND_ROW } from "./SiteBrand";
import HistoriasFamilia from "./HistoriasFamilia";
import { buttonClass } from "./ui";
import { Etiqueta } from "@/app/historias/partes";
import { HISTORIAS } from "@/lib/historias";
import { RESPALDOS, type Respaldo } from "@/lib/historias/tipos";

// Sin número ni dato de nadie: la persona escribe lo suyo y elige a quién mandarlo (igual que al final de cada historia).
const CONTAR = `https://wa.me/?text=${encodeURIComponent("Vi las historias de la familia y sé algo más: ")}`;

export default function Landing() {
  const listas = HISTORIAS.filter((h) => h.estado === "lista");
  // Dos historias que se cruzan en un matrimonio se presentan juntas: así Inicio no repite lo que ya muestra la lista.
  const juana = listas.find((h) => h.slug === "juana");
  const luis = listas.find((h) => h.slug === "luis-humberto");
  const pareja = juana && luis ? [juana, luis] : null;
  const unica = !pareja ? (listas[0] ?? null) : null;

  return (
    <div className="zb album min-h-screen text-ink">
      {/* Bienvenida */}
      <div className="on-dark overflow-hidden bg-burdeos text-white">
        <header className={`${BRAND_ROW} w-full gap-3`}>
          <SiteBrand />
          <nav aria-label="Secciones" className="ml-auto flex items-center gap-1 sm:gap-2">
            <Link href="/historias" className="flex min-h-12 items-center rounded-full px-4 text-base font-bold text-white/90 hover:bg-white/15 hover:text-white">
              Historias
            </Link>
            <Link href="/login" className="flex min-h-12 items-center rounded-full border border-white/50 px-5 text-base font-bold text-white hover:bg-white/10">
              Entrar
            </Link>
          </nav>
        </header>

        <main className="mx-auto grid w-full max-w-6xl gap-8 px-4 pb-14 pt-8 sm:px-6 sm:pt-12 lg:grid-cols-2 lg:items-center lg:gap-x-10 lg:pb-20">
          <div>
            <h1 className="text-balance font-slab text-4xl font-bold leading-[1.05] sm:text-5xl lg:text-6xl">Historias de la familia Zamora Balcázar</h1>
            <p className="mt-5 max-w-xl text-pretty text-xl leading-relaxed text-white/90">
              <strong className="font-bold text-white">Hola, familia.</strong> Aquí contamos la vida de nuestros antepasados, hacia atrás, con las actas de su familia y los mapas de su época. Cada frase dice de dónde viene.
            </p>
            <div className="mt-7">
              <Link
                href="/historias"
                className={buttonClass("principal", "!min-h-14 !border-adobe !bg-adobe !px-9 !text-xl !text-ink hover:!border-white hover:!bg-white focus-visible:!outline-white")}
              >
                Leer las historias <span aria-hidden="true">→</span>
              </Link>
              <p className="mt-4 max-w-md text-base text-white/90">
                ¿Eres de la familia y tienes invitación?{" "}
                <Link href="/login" className="inline-flex min-h-12 items-center font-bold text-white underline decoration-2 underline-offset-4 hover:text-trigo">
                  Entra al archivo completo
                </Link>
              </p>
            </div>
          </div>

          {/* Una ficha de papel con un gancho; detrás, otras dos asoman como un montón. Llega una sola vez al abrir la página. */}
          {(pareja || unica) && (
            <div className="al-ficha relative mx-auto w-full max-w-[26rem] pb-4 pt-6">
              <div aria-hidden="true" className="absolute inset-x-6 top-0 h-[92%] rotate-[5deg] rounded-md bg-[#eae3d2] shadow-[0_10px_24px_-10px_rgba(0,0,0,0.6)]" />
              <div aria-hidden="true" className="absolute inset-x-3 top-2 h-[92%] -rotate-[4deg] rounded-md bg-[#efe8d9] shadow-[0_10px_24px_-10px_rgba(0,0,0,0.6)]" />
              <article className="relative -rotate-[1.5deg] rounded-md bg-[#f7f4ed] p-6 pb-7 text-ink shadow-[0_28px_44px_-14px_rgba(0,0,0,0.8)] sm:p-8">
                <span aria-hidden="true" className="absolute -top-3 left-1/2 h-7 w-28 -translate-x-1/2 rotate-[-2deg] bg-trigo/90" />
                {pareja ? (
                  <>
                    <p className="text-balance font-maquina text-3xl leading-tight sm:text-4xl">Juana y Luis Humberto se casaron en Santiago en 1936.</p>
                    <span className="mt-3 block h-px bg-terra" aria-hidden="true" />
                    <p className="mt-4 text-pretty text-xl leading-relaxed">
                      Ella venía de Romeral, cerca de Curicó; él, de Culitrín, cerca de Paine. Cada uno tiene su historia, contada hacia atrás.
                    </p>
                    <ul className="mt-3">
                      {pareja.map((h) => (
                        <li key={h.slug}>
                          <Link
                            href={`/historias/${h.slug}`}
                            className="inline-flex min-h-12 items-center text-lg font-bold text-teja underline decoration-2 underline-offset-4 hover:text-burdeos focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-ink"
                          >
                            Leer la historia de {h.persona.nombre} →
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : (
                  unica && (
                    <>
                      <p className="text-balance font-maquina text-3xl leading-tight sm:text-4xl">{unica.pregunta}</p>
                      <span className="mt-3 block h-px bg-terra" aria-hidden="true" />
                      <p className="mt-4 text-pretty text-xl leading-relaxed">{unica.bajada}</p>
                      <Link
                        href={`/historias/${unica.slug}`}
                        className="mt-3 inline-flex min-h-12 items-center text-lg font-bold text-teja underline decoration-2 underline-offset-4 hover:text-burdeos focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-ink"
                      >
                        Leer la historia de {unica.persona.nombre} →
                      </Link>
                    </>
                  )
                )}
              </article>
            </div>
          )}
        </main>
      </div>
      <div className="alero-tejas [--tj:var(--color-burdeos)]" aria-hidden="true" />

      {/* Las historias */}
      <section className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-20" aria-labelledby="historias">
        <h2 id="historias" className="al-titulo al-regla text-balance !text-3xl sm:!text-4xl">Las historias</h2>
        <p className="mt-3 max-w-2xl text-pretty text-lg text-gris">Una por persona, contada desde ella hacia sus papás, sus abuelos y los que vinieron antes. Se leen un año a la vez.</p>
        <div className="mt-8">
          <HistoriasFamilia selfId={null} people={[]} publico />
        </div>

        {/* Cómo se leen: a quien ya está leyendo le sirve; a quien llega, no. Por eso va plegado. */}
        <details className="group mt-8 rounded-2xl border-2 border-line bg-white">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-5 text-xl font-bold [&::-webkit-details-marker]:hidden">
            Cómo saber si algo está probado
            <span className="text-base underline decoration-2 underline-offset-4">
              <span className="group-open:hidden">Ver</span>
              <span className="hidden group-open:inline">Cerrar</span>
            </span>
          </summary>
          <div className="al-aparece px-5 pb-5">
            <p className="zb-texto text-pretty">Cada frase de una historia lleva una etiqueta, para distinguir lo que dice un documento de lo que se cuenta en la familia.</p>
            <ul className="mt-3 space-y-3">
              {(Object.keys(RESPALDOS) as Respaldo[]).map((r) => (
                <li key={r} className="zb-texto">
                  <span className="-ml-2">
                    <Etiqueta de={r} />
                  </span>{" "}
                  {RESPALDOS[r].explica}
                </li>
              ))}
            </ul>
          </div>
        </details>
      </section>

      {/* Cómo entro */}
      <section id="como-entrar" className="bg-adobe-2" aria-labelledby="como-entro">
        <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-20">
          <h2 id="como-entro" className="al-titulo al-regla text-balance !text-3xl sm:!text-4xl">¿Cómo entro al archivo completo?</h2>
          <p className="mt-3 max-w-2xl text-pretty text-lg text-gris">El árbol, las fichas y todas las fotos del archivo son solo para la familia, con invitación.</p>
          <ol className="mt-8 grid gap-4 md:grid-cols-3">
            {[
              ["1", "Pide la invitación", "A quien te habló del archivo. Si la perdiste, que te la reenvíe."],
              ["2", "Revisa tu correo", "Te llega un mensaje con el enlace para crear tu cuenta. Si no aparece, mira en spam."],
              ["3", "Entra con ese correo", "Siempre con el mismo con el que te invitaron: con otro correo no funciona."],
            ].map(([n, t, d]) => (
              <li key={n} className="flex gap-4 rounded-2xl bg-white p-5 shadow-[0_6px_18px_-12px_rgba(0,0,0,0.4)] ring-1 ring-black/5">
                <span aria-hidden="true" className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-burdeos font-maquina text-2xl text-adobe">{n}</span>
                <div>
                  <h3 className="text-xl font-bold leading-snug">{t}</h3>
                  <p className="mt-1 text-lg leading-relaxed text-gris">{d}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Aportar */}
      <section className="on-dark bg-parra text-white" aria-labelledby="aportar">
        <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-20">
          <h2 id="aportar" className="max-w-2xl text-balance font-slab text-3xl font-bold leading-tight sm:text-4xl">¿Tienes algo de la familia?</h2>
          <p className="mt-3 max-w-xl text-pretty text-lg text-white/90">
            Una foto, una carta, un nombre que falta o lo que te contaron los abuelos: todo suma. No necesitas cuenta.
          </p>
          <p className="mt-6">
            <a
              href={CONTAR}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonClass("principal", "!min-h-14 !border-adobe !bg-adobe !px-8 !text-xl !text-ink hover:!border-white hover:!bg-white focus-visible:!outline-white")}
            >
              Yo sé algo: escribir por WhatsApp <span aria-hidden="true">↗</span>
            </a>
          </p>
          <p className="mt-3 max-w-xl text-base text-white/90">Se abre WhatsApp: tú escribes tu recuerdo y eliges a quién enviarlo. El archivo no guarda nada.</p>
        </div>
      </section>

      <footer className="on-dark bg-burdeos">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-1 border-t border-white/15 px-4 py-5 text-base text-white/85 sm:px-6">
          <p>Archivo Zamora Balcázar · Historias abiertas, archivo para la familia</p>
          <Link href="/login" className="inline-flex min-h-12 items-center underline decoration-2 underline-offset-4 hover:text-white">Entrar</Link>
        </div>
      </footer>
    </div>
  );
}
