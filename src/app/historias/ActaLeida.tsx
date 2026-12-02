import Link from "next/link";
import type { Lamina } from "@/lib/historias/tipos";

/**
 * El acta contada con palabras, para quien no tiene cuenta. La imagen del documento queda en el archivo de la familia
 * (vienen de FamilySearch y su permiso es para la familia); aquí se dice qué documento es y qué se lee en cada parte.
 */
export default function ActaLeida({ lamina, relato, pie }: { lamina: Lamina; relato: React.ReactNode; pie?: string }) {
  return (
    <div className="grid items-start gap-8 lg:grid-cols-2 lg:gap-12">
      <div className="max-w-3xl">{relato}</div>
      <section aria-label="Lo que dice el documento" className="rounded-2xl border-2 border-line bg-white p-5">
        <h2 className="font-slab text-[1.5rem] font-bold">Lo que dice el documento</h2>
        <p className="zb-texto mt-2">{lamina.descripcion}.</p>
        <ul className="mt-4 space-y-3">
          {lamina.detalles.map((d) => (
            <li key={d.clave} className="rounded-xl bg-adobe p-4">
              <p className="text-[1.125rem] font-bold">{d.boton}</p>
              <p className="zb-texto mt-1">{d.texto}</p>
              <p className="mt-2 font-maquina text-base leading-snug text-gris">
                <span className="sr-only">En el acta se lee: </span>«{d.escrito}»
              </p>
            </li>
          ))}
        </ul>
        <p className="zb-apoyo mt-4">
          {pie} La lectura se hizo desde la foto y falta que una persona la revise. La imagen del documento está en el archivo de la familia.{" "}
          <Link href="/login" className="inline-flex min-h-11 items-center font-bold text-ink underline decoration-2 underline-offset-4 hover:text-teja">
            Entrar para verla
          </Link>
        </p>
      </section>
    </div>
  );
}
