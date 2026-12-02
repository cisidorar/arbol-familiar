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

export default function Landing() {
  const listas = HISTORIAS.filter((h) => h.estado === "lista");
  const pronto = HISTORIAS.length - listas.length;
  const destacada = listas[0] ?? null;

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
            <p className="inline-block rounded-full bg-trigo px-4 py-1.5 text-base font-bold text-ink">
              {listas.length} {listas.length === 1 ? "historia lista" : "historias listas"}
              {pronto > 0 ? ` · ${pronto} en preparación` : ""}
            </p>
            <h1 className="mt-5 font-slab text-[3.25rem] font-bold leading-[1.02] sm:text-7xl">Hola, familia.</h1>
            <p className="mt-5 max-w-xl text-[1.1875rem] leading-relaxed text-white/90">
              Aquí contamos la vida de nuestros antepasados, hacia atrás, con las actas de su familia y los mapas de su época. Cada frase dice de dónde viene.
            </p>
            <div className="mt-7">
              <Link
                href="/historias"
                className={buttonClass("principal", "!min-h-14 !border-adobe !bg-adobe !px-9 !text-[1.25rem] !text-ink hover:!border-white hover:!bg-white focus-visible:!outline-white")}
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

          {/* Una ficha con la pregunta de una historia; detrás, otras dos asoman como un montón. */}
          {destacada && (
            <div className="relative mx-auto w-full max-w-[26rem] pb-4 pt-6">
              <div aria-hidden="true" className="absolute inset-x-6 top-0 h-[92%] rotate-[5deg] rounded-md bg-[#eae3d2] shadow-[0_10px_24px_-10px_rgba(0,0,0,0.6)]" />
              <div aria-hidden="true" className="absolute inset-x-3 top-2 h-[92%] -rotate-[4deg] rounded-md bg-[#efe8d9] shadow-[0_10px_24px_-10px_rgba(0,0,0,0.6)]" />
              <Link
                href={`/historias/${destacada.slug}`}
                className="relative block -rotate-[1.5deg] rounded-md bg-[#f7f4ed] p-6 pb-7 text-ink shadow-[0_28px_44px_-14px_rgba(0,0,0,0.8)] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-white sm:p-8"
              >
                <span aria-hidden="true" className="absolute -top-3 left-1/2 h-7 w-28 -translate-x-1/2 rotate-[-2deg] bg-trigo/90" />
                <span className="flex items-center justify-between font-maquina text-base uppercase tracking-[0.1em] text-gris">
                  <span>Una historia</span>
                  <span>{destacada.lugar}</span>
                </span>
                <span className="mt-2 block h-px bg-terra" aria-hidden="true" />
                <span className="mt-4 block font-maquina text-[1.875rem] leading-tight sm:text-[2.25rem]">{destacada.pregunta}</span>
                <span className="mt-3 block text-[1.1875rem] leading-relaxed">{destacada.bajada}</span>
                <span className="mt-4 block text-base font-bold text-teja">Leer la historia de {destacada.persona.nombre} →</span>
              </Link>
            </div>
          )}
        </main>
      </div>
      <div className="alero-tejas [--tj:var(--color-burdeos)]" aria-hidden="true" />

      {/* Las historias */}
      <section className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-20" aria-labelledby="historias">
        <h2 id="historias" className="al-titulo al-regla !text-[1.75rem] sm:!text-4xl">Las historias</h2>
        <p className="mt-3 max-w-2xl text-lg text-gris">Una por persona, contada desde ella hacia sus papás, sus abuelos y los que vinieron antes. Se leen un año a la vez.</p>
        <div className="mt-8">
          <HistoriasFamilia selfId={null} people={[]} publico />
        </div>
      </section>

      {/* Cómo están contadas */}
      <section className="bg-adobe-2" aria-labelledby="como-contadas">
        <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-20">
          <h2 id="como-contadas" className="al-titulo al-regla !text-[1.75rem] sm:!text-4xl">Cómo saber si algo está probado</h2>
          <p className="mt-3 max-w-2xl text-lg text-gris">Cada frase lleva una etiqueta. Así se distingue lo que dice un documento de lo que se cuenta en la familia.</p>
          <ul className="mt-8 grid gap-4 md:grid-cols-2">
            {(Object.keys(RESPALDOS) as Respaldo[]).map((r) => (
              <li key={r} className="rounded-2xl bg-white p-5 shadow-[0_6px_18px_-12px_rgba(0,0,0,0.4)] ring-1 ring-black/5">
                <p className="-ml-2">
                  <Etiqueta de={r} />
                </p>
                <p className="mt-2 text-[1.0625rem] leading-relaxed">{RESPALDOS[r].explica}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Cómo entro */}
      <section id="como-entrar" className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-20" aria-labelledby="como-entro">
        <h2 id="como-entro" className="al-titulo al-regla !text-[1.75rem] sm:!text-4xl">¿Cómo entro al archivo completo?</h2>
        <p className="mt-3 max-w-2xl text-lg text-gris">El árbol, las fichas y las fotos de los documentos son solo para la familia, con invitación.</p>
        <ol className="mt-8 grid gap-4 md:grid-cols-3">
          {[
            ["1", "Pide la invitación", "A quien te habló del archivo. Si la perdiste, que te la reenvíe."],
            ["2", "Revisa tu correo", "Te llega un mensaje con el enlace para crear tu cuenta. Si no aparece, mira en spam."],
            ["3", "Entra con ese correo", "Siempre con el mismo con el que te invitaron: con otro correo no funciona."],
          ].map(([n, t, d]) => (
            <li key={n} className="flex gap-4 rounded-2xl bg-white p-5 shadow-[0_6px_18px_-12px_rgba(0,0,0,0.4)] ring-1 ring-black/5">
              <span aria-hidden="true" className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-burdeos font-maquina text-2xl text-adobe">{n}</span>
              <div>
                <h3 className="text-[1.25rem] font-bold leading-snug">{t}</h3>
                <p className="mt-1 text-[1.0625rem] leading-relaxed text-gris">{d}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Aportar */}
      <section className="on-dark bg-parra text-white">
        <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-20">
          <h2 className="max-w-2xl font-slab text-[1.75rem] font-bold leading-tight sm:text-4xl">¿Tienes algo de la familia?</h2>
          <p className="mt-3 max-w-xl text-lg text-white/90">
            Al final de cada historia hay un botón para contar lo que sepas, sin cuenta. Todo suma:
          </p>
          <ul className="mt-6 flex flex-wrap gap-3">
            {["Fotos", "Actas", "Cartas", "Anécdotas de los abuelos", "Un nombre que falta"].map((t) => (
              <li key={t} className="rounded-full border-2 border-white/60 px-5 py-2 text-[1.0625rem] font-bold">{t}</li>
            ))}
          </ul>
        </div>
      </section>

      <footer className="on-dark bg-burdeos">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 border-t border-white/15 px-4 py-5 text-base text-white/85 sm:px-6">
          <p>Archivo Zamora Balcázar · Las historias son abiertas; el archivo completo es solo para la familia</p>
          <Link href="/login" className="inline-flex min-h-12 items-center underline decoration-2 underline-offset-4 hover:text-white">Entrar</Link>
        </div>
      </footer>
    </div>
  );
}
