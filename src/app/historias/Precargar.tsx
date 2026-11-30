"use client";

import { useEffect } from "react";

/** Pide de antemano la imagen del capítulo que sigue, para que no llegue en blanco. */
export default function Precargar({ src }: { src: string }) {
  useEffect(() => {
    const img = new window.Image();
    img.src = src;
  }, [src]);
  return null;
}
