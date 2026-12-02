import type { Metadata } from "next";
import Link from "next/link";
import HistoriasHeader from "@/components/HistoriasHeader";
import HistoriasFamilia from "@/components/HistoriasFamilia";
import { getSessionOptional } from "@/lib/auth/session";
import { getFamilyChartData } from "@/lib/data/tree";
import { getLinkedPersonId } from "@/lib/data/users";

export const metadata: Metadata = { title: "Historias de la familia · Archivo Zamora Balcázar" };
export const dynamic = "force-dynamic";

export default async function HistoriasPage() {
  // Sin cuenta la lista sale de los textos de las historias: no toca la base de datos.
  const session = await getSessionOptional();
  const [people, selfId] = session ? await Promise.all([getFamilyChartData(session.treeId), getLinkedPersonId(session.user.id)]) : [[], null];
  return (
    <div className="zb album min-h-screen text-ink [color-scheme:light]">
      <HistoriasHeader conCuenta={Boolean(session)} />
      <main className="mx-auto max-w-[88rem] px-4 py-8 sm:px-6 lg:py-12">
        <h1 className="zb-titulo">Historias de la familia</h1>
        <p className="mt-3 max-w-2xl text-[1.25rem] leading-relaxed">
          Vidas contadas hacia atrás, con las actas y los mapas de su época. Cada frase dice de dónde viene.
        </p>
        <div className="mt-7">
          <HistoriasFamilia selfId={selfId} people={people} titulo="h2" publico={!session} />
        </div>
        <p className="zb-texto mt-8 max-w-2xl">
          Las historias en preparación se irán sumando. Si tienes fotos, cartas o recuerdos de alguien de estas familias, al final de cada historia hay un botón para contarlo.
        </p>
        {session && (
          <p className="mt-2">
            <Link href="/" className="inline-flex min-h-12 items-center text-[1.125rem] font-bold underline decoration-2 underline-offset-4 hover:text-teja">
              Ir al árbol
            </Link>
          </p>
        )}
      </main>
    </div>
  );
}
