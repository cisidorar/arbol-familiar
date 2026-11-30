import { describe, expect, it } from "vitest";
import { zoomFor, type Region } from "../historias/zoom";
import { HISTORIAS, capituloDe, fotosDeHistorias, historiaDePersona, historiaLista, usosDeFoto } from "../historias";
import { compararDatos } from "../historias/cambios";

const image = { width: 2000, height: 714 };

describe("zoomFor", () => {
  it("sin zona, la foto entera y centrada", () => {
    const v = zoomFor({ width: 1000, height: 600 }, image, null);
    expect(v).toEqual({ scale: 1, x: 0, y: (600 - 357) / 2 });
  });

  it("cada zona de cada acta queda completa dentro del marco, en computador y en teléfono", () => {
    for (const lamina of HISTORIAS.flatMap((h) => h.capitulos.flatMap((c) => [c.acta, c.mapa, c.ademas?.acta, c.ademas?.mapa]))) {
      if (!lamina) continue;
      for (const frame of [{ width: 900, height: 620 }, { width: 358, height: 272 }]) {
        for (const { zona } of lamina.detalles) {
          const v = zoomFor(frame, lamina.imagen, zona);
          const drawnH = (frame.width * lamina.imagen.height) / lamina.imagen.width;
          const left = v.x + zona.x * frame.width * v.scale;
          const top = v.y + zona.y * drawnH * v.scale;
          expect(left).toBeGreaterThanOrEqual(-0.5);
          expect(top).toBeGreaterThanOrEqual(-0.5);
          expect(left + zona.w * frame.width * v.scale).toBeLessThanOrEqual(frame.width + 0.5);
          expect(top + zona.h * drawnH * v.scale).toBeLessThanOrEqual(frame.height + 0.5);
          expect(v.scale).toBeGreaterThan(1.2);
        }
      }
    }
  });

  it("no agranda más de lo que la foto aguanta sin verse borrosa", () => {
    const tiny: Region = { x: 0.5, y: 0.5, w: 0.01, h: 0.01 };
    expect(zoomFor({ width: 2000, height: 1000 }, image, tiny).scale).toBeCloseTo(1.6);
  });
});

describe("las historias", () => {
  const listas = HISTORIAS.filter((h) => h.estado === "lista");

  it("no repiten dirección ni persona", () => {
    expect(new Set(HISTORIAS.map((h) => h.slug)).size).toBe(HISTORIAS.length);
    expect(new Set(HISTORIAS.map((h) => h.persona.id)).size).toBe(HISTORIAS.length);
  });

  it("cada una lista va de lo más reciente a lo más antiguo, con a lo más 4 botones por imagen, y tiene cierre", () => {
    expect(listas.length).toBeGreaterThan(0);
    for (const h of listas) {
      const anios = h.capitulos.map((c) => Number(c.anio));
      expect(anios).toEqual([...new Set(anios)].sort((a, b) => b - a));
      for (const c of h.capitulos) for (const l of [c.acta ?? c.mapa, c.ademas?.acta ?? c.ademas?.mapa]) expect(l?.detalles.length ?? 0).toBeLessThanOrEqual(4);
      expect(h.pregunta && h.bajada && h.final.intro && h.final.preguntas.length && h.datos.length).toBeTruthy();
    }
  });

  it("los cruces apuntan a una historia anunciada", () => {
    for (const c of listas.flatMap((h) => h.capitulos)) if (c.otra) expect(HISTORIAS.map((h) => h.slug)).toContain(c.otra);
  });

  it("las que están en preparación no se pueden abrir", () => {
    const pronto = HISTORIAS.find((h) => h.estado === "pronto")!;
    expect(historiaLista(pronto.slug)).toBeNull();
    expect(historiaDePersona(pronto.persona.id)).toBeNull();
    expect(historiaLista("juana")?.persona.nombre).toBe("Juana");
    expect(capituloDe(historiaLista("juana")!, "1700")).toBe(-1);
  });
});

describe("compararDatos", () => {
  const datos = [{ personaId: "a", hecho: "BIRT" as const, fecha: "1910-09-29", que: "Nacimiento de Ana" }];
  it("no avisa si la fecha sigue en la ficha, aunque haya otra del mismo tipo", () => {
    expect(compararDatos({ datos }, [{ personaId: "a", hecho: "BIRT", fecha: "1911-01-01" }, { personaId: "a", hecho: "BIRT", fecha: "1910-09-29" }])).toEqual([]);
  });
  it("avisa si cambió o si se borró", () => {
    expect(compararDatos({ datos }, [{ personaId: "a", hecho: "BIRT", fecha: "1910-09-30" }])).toEqual([
      { personaId: "a", que: "Nacimiento de Ana", antes: "29 de septiembre de 1910", ahora: "30 de septiembre de 1910" },
    ]);
    expect(compararDatos({ datos }, [])[0].ahora).toBe("que no hay fecha");
  });
});

describe("fotos de las historias", () => {
  it("dice en qué capítulo se usa una foto, para avisar antes de eliminarla", () => {
    const [uso] = fotosDeHistorias();
    expect(usosDeFoto(uso.fotoId)).toContain(`la historia de ${uso.historia.persona.nombre} (${uso.anio})`);
    expect(usosDeFoto("00000000-0000-0000-0000-000000000000")).toEqual([]);
  });
});
