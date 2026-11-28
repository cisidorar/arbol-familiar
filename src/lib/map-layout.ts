// Acomoda los marcadores del mapa. Los círculos se quedan en su comuna (se corren solo lo justo para
// no taparse) y lo que cambia de lugar es el nombre: debajo, al lado o arriba, donde haya espacio.

export type MarkerInput = {
  code: string;
  /** Centro de la comuna, en unidades del dibujo. */
  x: number;
  y: number;
  /** Radio del círculo. */
  r: number;
  /** Ancho y alto del nombre. */
  labelW: number;
  labelH: number;
  /** Cuántos antepasados: los que tienen más se mueven menos y eligen primero dónde va su nombre. */
  weight: number;
};

/** Caja del nombre: esquina de arriba a la izquierda y tamaño. */
export type LabelBox = { x: number; y: number; w: number; h: number };
export type PlacedMarker = MarkerInput & { cx: number; cy: number; label: LabelBox };

/** Cuánta superficie comparten dos cajas. */
export function boxOverlap(a: LabelBox, b: LabelBox): number {
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return w > 1e-6 && h > 1e-6 ? w * h : 0;
}

export const circleBox = (m: { cx: number; cy: number; r: number }): LabelBox => ({ x: m.cx - m.r, y: m.cy - m.r, w: 2 * m.r, h: 2 * m.r });

/** Lugares posibles para el nombre, del preferido al menos preferido; `far` lo aleja un poco más. */
function candidates(m: MarkerInput & { cx: number; cy: number }, far: number): LabelBox[] {
  const { cx, cy, r, labelW: w, labelH: h } = m;
  const d = r + far;
  const at = (x: number, y: number) => ({ x, y, w, h });
  return [
    at(cx - w / 2, cy + d), // debajo
    at(cx + d, cy - h / 2), // a la derecha
    at(cx - d - w, cy - h / 2), // a la izquierda
    at(cx - w / 2, cy - d - h), // arriba
    at(cx + d * 0.7, cy + d * 0.7),
    at(cx - d * 0.7 - w, cy + d * 0.7),
    at(cx + d * 0.7, cy - d * 0.7 - h),
    at(cx - d * 0.7 - w, cy - d * 0.7 - h),
  ];
}

export function placeMarkers<T extends MarkerInput>(items: T[], gap = 0, rounds = 200): (T & PlacedMarker)[] {
  // Orden fijo: con los mismos datos sale siempre el mismo dibujo.
  const placed = [...items]
    .sort((a, b) => b.weight - a.weight || a.y - b.y || a.x - b.x || a.code.localeCompare(b.code))
    .map((m) => ({ ...m, cx: m.x, cy: m.y, label: { x: 0, y: 0, w: m.labelW, h: m.labelH } }));

  // 1. Círculos: se separan en la línea que une sus centros, que es el camino más corto.
  for (let n = 0; n < rounds; n++) {
    let moved = false;
    for (let i = 0; i < placed.length; i++) {
      for (let j = i + 1; j < placed.length; j++) {
        const a = placed[i], b = placed[j];
        const dx = b.cx - a.cx, dy = b.cy - a.cy;
        const dist = Math.hypot(dx, dy);
        const missing = a.r + b.r + gap - dist;
        if (missing <= 1e-4) continue;
        moved = true;
        const ux = dist > 1e-9 ? dx / dist : 1;
        const uy = dist > 1e-9 ? dy / dist : 0;
        const shareA = b.weight / (a.weight + b.weight);
        a.cx -= ux * missing * shareA;
        a.cy -= uy * missing * shareA;
        b.cx += ux * missing * (1 - shareA);
        b.cy += uy * missing * (1 - shareA);
      }
    }
    if (!moved) break;
  }

  // 2. Nombres: el primer lugar libre; si no hay ninguno, el que tape menos.
  const taken: LabelBox[] = placed.map(circleBox);
  for (const m of placed) {
    let best: LabelBox | null = null;
    let bestCost = Infinity;
    for (const far of [gap, gap + m.labelH * 0.8]) {
      for (const box of candidates(m, far)) {
        const cost = taken.reduce((sum, t) => sum + boxOverlap(box, t), 0);
        if (cost < bestCost) {
          best = box;
          bestCost = cost;
        }
        if (bestCost === 0) break;
      }
      if (bestCost === 0) break;
    }
    m.label = best!;
    taken.push(best!);
  }
  return placed;
}
