import type { Foto } from "@/lib/historias/tipos";

/** Una foto de la familia. Siempre dice que está restaurada y que no tiene fecha: no es una prueba como un acta. */
export default function FotoFamiliar({ foto, className }: { foto: Foto; className?: string }) {
  return (
    <figure className={className}>
      <a href={foto.src} target="_blank" rel="noopener noreferrer">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={foto.src} alt={foto.alt} width={foto.imagen.width} height={foto.imagen.height} className="h-auto w-full rounded-2xl border-2 border-line bg-white" />
      </a>
      <figcaption className="zb-apoyo mt-2">{foto.pie} Foto restaurada digitalmente, sin fecha.</figcaption>
    </figure>
  );
}
