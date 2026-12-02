// El encabezado de las páginas abiertas (historias). Mismo burdeos, logo y alero que la portada; solo lleva lo que
// una visita puede usar: las historias y «Entrar» para la familia.

import Link from "next/link";
import SiteBrand, { BRAND_ROW } from "./SiteBrand";

export default function PublicHeader({ current = null }: { current?: "historias" | null }) {
  return (
    <>
      <header className="zb on-dark bg-burdeos text-white print:hidden">
        <div className={`${BRAND_ROW} w-full gap-3`}>
          <SiteBrand />
          <nav aria-label="Secciones" className="ml-auto flex items-center gap-1 sm:gap-2">
            <Link
              href="/historias"
              aria-current={current === "historias" ? "page" : undefined}
              className={`flex min-h-12 items-center rounded-full px-4 text-base font-bold ${current === "historias" ? "bg-adobe text-ink" : "text-white/90 hover:bg-white/15 hover:text-white"}`}
            >
              Historias
            </Link>
            <Link href="/login" className="flex min-h-12 items-center rounded-full border border-white/50 px-5 text-base font-bold text-white hover:bg-white/10">
              Entrar
            </Link>
          </nav>
        </div>
      </header>
      <div className="alero-tejas [--tj:var(--color-burdeos)] print:hidden" aria-hidden="true" />
    </>
  );
}
