import Image from "next/image";
import Link from "next/link";
import { HISTORIAS, type Historia } from "@/lib/historias";
import { parentescoCon } from "@/lib/historias/parentesco";
import type { GraphPerson } from "@/lib/lineage";

type Persona = GraphPerson & { data: GraphPerson["data"] & { birth_year?: number | null } };

/**
 * Las historias de la familia, una tarjeta por persona. La usan Inicio y /historias. Las que ya se pueden leer van
 * primero y llevan su imagen; las que vienen muestran el año de nacimiento y llevan a la ficha: ninguna tarjeta
 * queda sin salida.
 */
export default function HistoriasFamilia({ selfId, people, titulo = "h3", publico = false }: { selfId: string | null; people: Persona[]; titulo?: "h2" | "h3"; publico?: boolean }) {
  const byId = new Map(people.map((p) => [p.id, p]));
  const orden = [...HISTORIAS].sort((a, b) => Number(a.estado === "pronto") - Number(b.estado === "pronto"));
  // Sin cuenta solo se muestran las que ya se pueden leer: una tarjeta de imagen vacía para las que vienen parece rota
  // (y no hay año de nacimiento que poner). Esas van en una lista corta, «Próximamente».
  const tarjetas = publico ? orden.filter((h) => h.estado === "lista") : orden;
  const proximas = publico ? orden.filter((h) => h.estado === "pronto") : [];
  return (
    <>
      <ul className={`grid gap-4 ${publico ? "sm:grid-cols-2" : "sm:grid-cols-2 xl:grid-cols-4"}`}>
        {tarjetas.map((h) => (
          <Tarjeta
            key={h.slug}
            historia={h}
            titulo={titulo}
            parentesco={parentescoCon(selfId, h.persona.id, people)}
            nacio={byId.get(h.persona.id)?.data.birth_year ?? null}
            publico={publico}
          />
        ))}
      </ul>
      {proximas.length > 0 && <Proximamente historias={proximas} titulo={titulo} />}
    </>
  );
}

/** Las historias que se vienen, con su lugar: una promesa breve, no un recuadro por cada una. */
function Proximamente({ historias, titulo: Titulo }: { historias: Historia[]; titulo: "h2" | "h3" }) {
  return (
    <div className="mt-8">
      <Titulo className="font-slab text-2xl font-bold leading-tight">Próximamente</Titulo>
      <ul className="mt-2 space-y-1">
        {historias.map((h) => (
          <li key={h.slug} className="text-lg">
            <span className="font-bold">La historia de {h.persona.nombre}</span>
            <span className="text-gris"> · {h.lugar}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Tarjeta({ historia: h, parentesco, nacio, titulo: Titulo, publico }: { historia: Historia; parentesco: string | null; nacio: number | null; titulo: "h2" | "h3"; publico: boolean }) {
  const lista = h.estado === "lista";
  const href = lista ? `/historias/${h.slug}` : `/persona/${h.persona.id}`;
  // Una historia que aún no se escribe lleva a su ficha, que pide cuenta: a una visita se le muestra sin enlace.
  const sinEnlace = !lista && publico;
  const clases = `group flex h-full overflow-hidden rounded-2xl border-2 bg-white sm:flex-col ${lista ? "border-burdeos" : "border-dashed border-ink/50"}`;
  const contenido = (
    <>
        {/* En el teléfono, las que vienen van compactas (el año al costado); la que se puede leer, grande. */}
        <span className={`relative block shrink-0 ${lista ? "hidden aspect-[16/10] w-full sm:block" : "grid w-24 place-items-center bg-adobe-2 sm:aspect-[16/10] sm:w-full"}`}>
          {lista && h.tarjeta ? (
            <Image src={h.tarjeta.src} alt={h.tarjeta.alt} fill unoptimized sizes="(min-width: 1280px) 22rem, 50vw" className="object-cover" />
          ) : (
            <span className="font-maquina text-2xl text-burdeos sm:text-4xl">{nacio ?? ""}</span>
          )}
        </span>
        <span className="flex min-w-0 flex-1 flex-col p-4">
          {lista && h.tarjeta && (
            <span className="relative mb-3 block aspect-[16/9] w-full overflow-hidden rounded-lg sm:hidden">
              <Image src={h.tarjeta.src} alt={h.tarjeta.alt} fill unoptimized sizes="90vw" className="object-cover" />
            </span>
          )}
          <Titulo className="font-slab text-2xl font-bold leading-tight">La historia de {h.persona.nombre}</Titulo>
          {parentesco && <span className="mt-1 text-base font-bold text-burdeos">{parentesco.charAt(0).toUpperCase() + parentesco.slice(1)}</span>}
          <span className="zb-apoyo mt-1">{h.lugar}</span>
          <span className="mt-auto pt-3">
            {lista ? (
              <span className="inline-flex min-h-12 items-center rounded-full bg-teja px-6 text-[1.125rem] font-bold text-white group-hover:bg-burdeos">Leer la historia →</span>
            ) : (
              <span className="text-base">
                <span className="font-bold">En preparación.</span>
                {!sinEnlace && (
                  <>
                    {" "}
                    <span className="underline decoration-2 underline-offset-4 group-hover:text-teja">Ver su ficha</span>
                  </>
                )}
              </span>
            )}
          </span>
        </span>
    </>
  );
  return <li>{sinEnlace ? <div className={clases}>{contenido}</div> : <Link href={href} className={`${clases} al-mueve`}>{contenido}</Link>}</li>;
}
