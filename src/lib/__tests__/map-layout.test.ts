import { describe, expect, it } from "vitest";
import { boxOverlap, circleBox, placeMarkers, type MarkerInput } from "../map-layout";

const m = (code: string, x: number, y: number, weight = 1): MarkerInput => ({ code, x, y, r: 5, labelW: 30, labelH: 8, weight });
const moved = (p: { x: number; y: number; cx: number; cy: number }) => Math.hypot(p.cx - p.x, p.cy - p.y);

describe("placeMarkers", () => {
  it("no mueve los que no se tapan y pone el nombre debajo", () => {
    for (const p of placeMarkers([m("a", 0, 0), m("b", 100, 100)])) {
      expect([p.cx, p.cy]).toEqual([p.x, p.y]);
      expect(p.label).toEqual({ x: p.x - 15, y: p.y + 5, w: 30, h: 8 });
    }
  });

  it("en un grupo apretado nada se tapa y los círculos quedan cerca de su comuna", () => {
    const out = placeMarkers([m("a", 0, 0, 3), m("b", 1, 4, 1), m("c", -2, 8, 1), m("d", 14, 3, 6)]);
    const boxes = out.flatMap((p) => [circleBox(p), p.label]);
    for (let i = 0; i < out.length; i++)
      for (let j = i + 1; j < out.length; j++)
        expect(Math.hypot(out[i].cx - out[j].cx, out[i].cy - out[j].cy)).toBeGreaterThanOrEqual(10 - 0.01);
    for (let i = 0; i < boxes.length; i++)
      for (let j = i + 1; j < boxes.length; j++) {
        // Un círculo y su propio nombre, o dos círculos (ya medidos como círculos), no cuentan.
        if (i % 2 === 0 && (j === i + 1 || j % 2 === 0)) continue;
        expect(boxOverlap(boxes[i], boxes[j])).toBe(0);
      }
    for (const p of out) expect(moved(p)).toBeLessThanOrEqual(12);
  });

  it("mueve menos al que tiene más antepasados", () => {
    const out = placeMarkers([m("grande", 0, 0, 9), m("chico", 1, 0, 1)]);
    expect(moved(out.find((p) => p.code === "grande")!)).toBeLessThan(moved(out.find((p) => p.code === "chico")!));
  });
});
