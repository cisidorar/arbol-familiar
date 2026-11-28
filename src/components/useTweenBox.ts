"use client";

import { useEffect, useRef, useState } from "react";

type Box = [number, number, number, number];

const DURATION = 450;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/**
 * El encuadre del mapa viaja hasta su destino en vez de saltar: así no se pierde dónde se estaba.
 * El tamaño cambia en proporción (acercar se siente parejo). Un destino nuevo parte desde donde va.
 * Con `instant` (al arrastrar) o con "reducir movimiento" no hay viaje.
 */
export function useTweenBox(target: Box | null, instant: boolean): Box | null {
  const [shown, setShown] = useState<Box | null>(target);
  const current = useRef<Box | null>(target);
  const key = target ? target.join(" ") : "";

  useEffect(() => {
    const from = current.current;
    if (!target) return;
    const still = instant || !from || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const t = still ? 1 : Math.min(1, Math.max(0, (now - start) / DURATION));
      let next: Box = target;
      if (t < 1 && from) {
        const k = ease(t);
        const size = (lo: number, hi: number) => {
          const a = from[hi] - from[lo], b = target[hi] - target[lo];
          return a * Math.pow(b / a, k);
        };
        const mid = (lo: number, hi: number) => (from[lo] + from[hi]) / 2 + ((target[lo] + target[hi]) / 2 - (from[lo] + from[hi]) / 2) * k;
        const w = size(0, 2), h = size(1, 3), x = mid(0, 2), y = mid(1, 3);
        next = [x - w / 2, y - h / 2, x + w / 2, y + h / 2];
      }
      current.current = next;
      setShown(next);
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [key, instant]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!target) return null;
  return instant ? target : (shown ?? target);
}
