import type { Dato, Historia } from "./tipos";

/** Un hecho con fecha de una ficha. Los de pareja (matrimonio) llegan una vez por cada uno. */
export type HechoConFecha = { personaId: string; hecho: string; fecha: string | null };
export type Cambio = { personaId: string; que: string; antes: string; ahora: string };

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const enPalabras = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} de ${MESES[m - 1]} de ${y}`;
};

/** Las fechas que la historia usa y que ya no están en su ficha (se cambiaron o se borraron). */
export function compararDatos(historia: Pick<Historia, "datos">, hechos: HechoConFecha[]): Cambio[] {
  return historia.datos.flatMap((d: Dato) => {
    const suyos = hechos.filter((h) => h.personaId === d.personaId && h.hecho === d.hecho);
    if (suyos.some((h) => h.fecha === d.fecha)) return [];
    const fechas = suyos.flatMap((h) => (h.fecha ? [enPalabras(h.fecha)] : []));
    return [{ personaId: d.personaId, que: d.que, antes: enPalabras(d.fecha), ahora: fechas.length ? fechas.join(" y ") : "que no hay fecha" }];
  });
}
