"use client";

import { useEffect, useRef } from "react";

/**
 * Hace brotar las guías de parra (.al-guia) cuando la lista entra en pantalla, una sola vez.
 * Sin JavaScript, sin IntersectionObserver o si ya está a la vista al cargar, todo se ve quieto y completo:
 * solo se esconde para animar lo que todavía está fuera de la pantalla.
 */
export default function Brota({ className, children }: { className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window)) return;
    if (el.getBoundingClientRect().top < window.innerHeight * 0.9) return;
    el.dataset.brota = "espera";
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        el.dataset.brota = "ya";
        io.disconnect();
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      delete el.dataset.brota;
    };
  }, []);

  return (
    <ul ref={ref} className={className}>
      {children}
    </ul>
  );
}
