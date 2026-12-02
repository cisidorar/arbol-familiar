"use client";

import Link from "next/link";
import { fraseDeParentesco } from "@/lib/historias/parentesco-generico";
import type { Pariente } from "@/lib/historias/tipos";
import { useElegido } from "./parentesco-elegido";

/**
 * Bajo el título de un capítulo, para quien no tiene cuenta: quién es esta persona, dicho desde la de la historia
 * («la abuela de Luis Humberto») o, si la persona contó cómo es ella, desde ella («tu bisabuela»).
 */
export default function ParentescoCapitulo({
  grupo,
  nombre,
  pariente,
  deQuien,
  cambiarHref,
}: {
  grupo: string;
  nombre: string;
  pariente: Pariente | undefined;
  /** De quién se habla en la forma neutral: la persona de la historia. */
  deQuien: string;
  /** A dónde ir para cambiar la respuesta (la portada de la historia). */
  cambiarHref: string;
}) {
  const elegido = useElegido(grupo);
  const frase = fraseDeParentesco({ nombre, pariente, elegido, deQuien });
  if (!frase) return null;
  return (
    <p className="mt-3 text-[1.25rem] font-bold text-burdeos">
      {frase}
      {typeof elegido === "number" && (
        <>
          {" "}
          <Link href={`${cambiarHref}#parentesco`} className="inline-flex min-h-11 items-center text-base underline decoration-2 underline-offset-4 hover:text-teja">
            Cambiar
          </Link>
        </>
      )}
    </p>
  );
}
