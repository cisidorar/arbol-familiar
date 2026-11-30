"use client";

import { useLinkStatus } from "next/link";

/** Va dentro de un enlace: si el capítulo tarda en llegar, muestra que el toque se recibió. */
export default function Espera() {
  const { pending } = useLinkStatus();
  return <span aria-hidden="true" className={`historia-espera ${pending ? "historia-espera-activa" : ""}`} />;
}
