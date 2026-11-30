// Cuánto agrandar y mover una foto para que una zona quede centrada y completa en el marco. Lógica pura.

export type Size = { width: number; height: number };
/** Zona de la foto en fracciones (0 a 1) de su ancho y alto: no cambia con el tamaño en pantalla. */
export type Region = { x: number; y: number; w: number; h: number };
export type View = { scale: number; x: number; y: number };

/** Aire alrededor de la zona, para que se vea en su contexto. */
const FILL = 0.86;
/** Más que esto (respecto de los píxeles reales de la foto) se ve borroso. */
const MAX_PIXEL_RATIO = 1.6;

/**
 * La foto se dibuja al ancho del marco (`frame`). Devuelve la escala y el desplazamiento, en píxeles, para
 * aplicar con origen arriba a la izquierda. Sin zona: la foto entera, centrada.
 */
export function zoomFor(frame: Size, image: Size, region: Region | null): View {
  if (!frame.width || !frame.height) return { scale: 1, x: 0, y: 0 };
  const drawn = { width: frame.width, height: (frame.width * image.height) / image.width };
  const whole = Math.min(1, frame.height / drawn.height);
  let scale = whole;
  let cx = 0.5;
  let cy = 0.5;
  if (region) {
    const fit = Math.min(frame.width / (region.w * drawn.width), frame.height / (region.h * drawn.height)) * FILL;
    const sharpest = (image.width / drawn.width) * MAX_PIXEL_RATIO;
    scale = Math.max(whole, Math.min(fit, sharpest));
    cx = region.x + region.w / 2;
    cy = region.y + region.h / 2;
  }
  // Centrar la zona sin dejar huecos: si la foto agrandada es mayor que el marco, sus bordes no entran en él.
  const place = (frameSide: number, drawnSide: number, center: number) => {
    const size = drawnSide * scale;
    if (size <= frameSide) return (frameSide - size) / 2;
    return Math.min(0, Math.max(frameSide - size, frameSide / 2 - center * size));
  };
  return { scale, x: place(frame.width, drawn.width, cx), y: place(frame.height, drawn.height, cy) };
}
