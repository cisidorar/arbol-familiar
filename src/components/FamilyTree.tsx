"use client";

import { useEffect, useRef, useState, type MutableRefObject } from "react";
import "family-chart/styles/family-chart.css";
import {
  collapseSiblings,
  decideExpand,
  emptyExpanded,
  expandDirection,
  pruneHierarchy,
  pruneToLine,
  shownSiblings,
  siblingsSide,
  collapseParents,
  revealShift,
  type ExpandAction,
  type Expanded,
} from "@/lib/tree-nav";
import { moreRelativesText } from "@/lib/plain-words";
import { countCrossings, pathWithJumps } from "@/lib/link-jumps";
import { allRelativesDisplayed, layoutAncestry, makeChildSort, tightenCouples, treeDimensions, type LayoutDatum } from "@/lib/tree-layout";

const HTML_ESCAPES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
/** Texto seguro para meter en HTML armado a mano. */
const escapeHtml = (text: unknown) => String(text ?? "").replace(/[&<>"']/g, (c) => HTML_ESCAPES[c]);

type ChartDatum = {
  id: string;
  data: {
    gender: "M" | "F";
    first_name: string;
    last_name: string;
    label: string;
    birth_year: number | null;
    est_birth_year?: number | null;
    death_year: number | null;
    is_living: boolean;
    is_child: boolean;
    needs_review?: boolean;
    /** Está arriba de un vínculo que es teoría (sin acta): la tarjeta y la línea van de otro color. */
    theory?: boolean;
    /** Con quiénes estuvo casada o casado y ya se divorció: la línea hacia ellos se dibuja punteada. */
    divorced_from?: string[];
  };
  rels: { parents: string[]; children: string[]; spouses: string[] };
};

export interface TreeControls {
  zoomBy: (factor: number) => void;
  fit: () => void;
  /** Centra la vista en la persona del centro del árbol, a una escala que se lee. */
  centerOnMain: () => void;
}

interface Props {
  data: ChartDatum[];
  mainId: string | null;
  /** Si el tronco es un antepasado lejano de quien mira: el camino de
   *  descendientes desde el tronco hasta esa persona. El árbol se muestra
   *  comprimido a esa línea (el resto de la familia queda cerrado). */
  line?: string[] | null;
  /** Cambia cuando se editó una persona: hay que redibujar las tarjetas. */
  version: number;
  /** En «Solo mi familia»: cuántos familiares (hijos, padres, parejas) de cada persona quedaron fuera.
   *  La tarjeta lo dice con un botón que abre el árbol completo centrado en ella. */
  hiddenRelatives?: ReadonlyMap<string, number> | null;
  onShowAll?: (id: string) => void;
  /** En «Solo mi familia»: los hijos y exparejas de quien mira van cerrados; la tarjeta de esa persona lo dice con este texto. */
  ownCollapsed?: { id: string; label: string } | null;
  /** Abre esos hijos y exparejas sin salir de «Solo mi familia». */
  onOpenOwn?: () => void;
  /** Sube para volver el árbol a su vista de partida: ramas cerradas y encuadre completo. */
  resetKey?: number;
  /** Recibe los controles para acercar, alejar y ver todo el árbol (botones de quien lo usa). */
  controlsRef?: MutableRefObject<TreeControls | null>;
  onSelectPerson: (id: string) => void;
  /** Avisa si la persona del centro del árbol está a la vista (para destacar "Volver a mí"). */
  onCenterVisibility?: (visible: boolean) => void;
  /** La persona cuya ficha está abierta: su tarjeta se marca y no queda tapada por el panel. */
  selectedId?: string | null;
  /** Pide centrar el árbol en otra persona. El tronco lo guarda quien usa
   *  este componente (para poder ofrecer "volver"), acá solo se avisa. */
  onRecenter: (id: string) => void;
  /** Si se pasa, cada tarjeta lleva un "+" para agregarle un familiar; se
   *  avisa de quién y dónde quedó el botón en la pantalla (para abrir el
   *  menú a su lado). Solo para quien puede editar. */
  onAddRelative?: (id: string, rect: DOMRect) => void;
}

// Generaciones que se ven hacia arriba y hacia abajo del tronco antes de
// abrir ninguna rama a mano.
const DEFAULT_DEPTH = 2;

// Las líneas que no son de pareja (de un hijo a sus padres) family-chart las
// dibuja con una curva suavizada (d3.curveBasis). Cuando varios hermanos
// comparten el mismo tramo final hacia sus padres, cada línea es su propia
// curva: aunque terminan en los mismos puntos, la curva se dobla distinto
// según de dónde viene cada una, así que ese tramo compartido no queda
// exactamente encima y se ve como dos líneas en vez de una. Reemplazamos esa
// curva por segmentos rectos (mismos puntos, solo sin suavizar): un tramo
// recto entre los mismos dos puntos siempre cae exactamente igual sin
// importar de dónde venía la línea antes, así que el tramo compartido queda
// perfecto. `stroke-linejoin: round` en globals.css redondea los codos para
// que no se vean en ángulo recto.
/** Cuánto se baja (px, hacia los hijos) la barra de los padres de una pareja. */
const SPOUSE_BAR_SHIFT = 26;

/**
 * Las rectas ya calculadas por árbol, mientras las curvas de la librería no cambien: el
 * cálculo (grupos, alturas, cruces) no se repite en cada cuadro de la animación.
 */
const straightCache = new WeakMap<HTMLElement, { sig: string; targets: (string | null)[] }>();

type LinkDatum = {
  curve?: boolean; spouse?: boolean; d?: [number, number][];
  is_ancestry?: boolean;
  source?: { spouse?: unknown };
};
const datumOf = (path: SVGPathElement) => (path as unknown as { __data__?: LinkDatum }).__data__;

/** Reemplaza las curvas de la librería por líneas rectas (ver comentario arriba). */
function straightenLinks(container: HTMLElement) {
  const paths = Array.from(container.querySelectorAll<SVGPathElement>(".links_view path.link"));
  const sig = paths
    .map((p) => {
      const d = datumOf(p);
      return `${d?.is_ancestry ? "a" : "p"}${d?.source?.spouse ? "s" : ""}${d?.d?.map((q) => `${Math.round(q[0])},${Math.round(q[1])}`).join(" ") ?? "-"}`;
    })
    .join("|");
  let entry = straightCache.get(container);
  if (!entry || entry.sig !== sig) {
    entry = { sig, targets: computeStraightTargets(paths) };
    straightCache.set(container, entry);
  }
  paths.forEach((path, i) => {
    // La línea entre una pareja que ya se divorció va punteada.
    const d = datumOf(path) as (LinkDatum & { source?: { data?: { id?: string; data?: { divorced_from?: string[] } } }; target?: { data?: { id?: string } } }) | undefined;
    const divorced = Boolean(d?.spouse && d.target?.data?.id && d.source?.data?.data?.divorced_from?.includes(d.target.data.id));
    path.classList.toggle("link-divorced", divorced);
    // Teoría: la línea que une a los padres con su hijo cuando los padres están arriba de un vínculo sin acta.
    // En esas líneas `source` son los dos padres (un arreglo) y `target` el hijo.
    type TheoryNode = { data?: { data?: { theory?: boolean } } };
    const link = d as { spouse?: boolean; source?: TheoryNode | TheoryNode[]; target?: TheoryNode } | undefined;
    const ends = [...(Array.isArray(link?.source) ? link.source : [link?.source]), link?.target];
    path.classList.toggle("link-theory", Boolean(!link?.spouse && ends.some((n) => n?.data?.data?.theory)));
    const target = entry.targets[i];
    if (target && path.getAttribute("d") !== target) path.setAttribute("d", target);
  });
}

function computeStraightTargets(paths: SVGPathElement[]): (string | null)[] {
  // Todos los hijos de unos mismos padres terminan su línea en el mismo punto
  // (el punto medio entre los dos padres): sirve de identificador del grupo.
  // Las líneas van del hijo al punto medio de sus padres, sean los de la línea directa, los
  // de un hermano agregado o los hijos de alguien que baja.
  const groupKey = (d: LinkDatum) => {
    const end = d.d?.[d.d.length - 1];
    return end ? `${Math.round(end[0])},${Math.round(end[1])}` : "";
  };

  // Cada grupo de hermanos (los hijos de unos mismos padres) comparte una barra
  // horizontal. La librería pone todas las barras de una misma fila a la misma
  // altura, así que si dos familias distintas tienen tramos que se solapan
  // (p. ej. los padres de dos parejas que entraron por matrimonio, o los de
  // una pareja y los de la persona principal), las barras se funden en una
  // sola y parece que los cuatro padres lo son de todos los hijos. Cada grupo
  // recibe su propia altura: primero la de siempre (la línea directa, en su
  // lugar; las parejas, bajadas SPOUSE_BAR_SHIFT) y, si choca con otra barra
  // que se solapa a los lados, la primera alternativa libre.
  // Los hermanos de una pareja (que `layoutAncestry` agrega como tarjetas
  // aparte) cuelgan de los mismos padres y comparten el grupo, así que bajan
  // junto con ella.
  type Group = { key: string; minX: number; maxX: number; barY: number; spouseSide: boolean };
  const groups = new Map<string, Group>();
  for (const path of paths) {
    const datum = datumOf(path);
    if (!datum?.curve || datum.spouse || !datum.d || datum.d.length < 6) continue;
    const key = groupKey(datum);
    const xs = [datum.d[0][0], datum.d[datum.d.length - 1][0]];
    let g = groups.get(key);
    if (!g) {
      g = { key, minX: Infinity, maxX: -Infinity, barY: datum.d[1][1], spouseSide: false };
      groups.set(key, g);
    }
    g.minX = Math.min(g.minX, ...xs);
    g.maxX = Math.max(g.maxX, ...xs);
    if (datum.source?.spouse) g.spouseSide = true;
  }

  const BLOOD_OFFSETS = [0, -13, 13, -26];
  const SPOUSE_OFFSETS = [SPOUSE_BAR_SHIFT, 13, -13, -26];
  const placed: { y: number; minX: number; maxX: number }[] = [];
  const offsetOf = new Map<string, number>();
  const ordered = [...groups.values()].sort(
    (a, b) => Number(a.spouseSide) - Number(b.spouseSide) || a.minX - b.minX,
  );
  for (const g of ordered) {
    const options = g.spouseSide ? SPOUSE_OFFSETS : BLOOD_OFFSETS;
    const free = options.find((off) =>
      placed.every(
        (p) => Math.abs(p.y - (g.barY + off)) >= 9 || p.maxX < g.minX - 60 || p.minX > g.maxX + 60,
      ),
    );
    const off = free ?? options[0];
    offsetOf.set(g.key, off);
    placed.push({ y: g.barY + off, minX: g.minX, maxX: g.maxX });
  }

  const targets: (string | null)[] = paths.map(() => null);
  const build = () => {
    const lines: { i: number; key: string; pts: [number, number][] }[] = [];
    paths.forEach((path, i) => {
      const datum = datumOf(path);
      if (!datum?.curve || datum.spouse || !datum.d) return;
      const key = groupKey(datum);
      const dy = offsetOf.get(key) ?? 0;
      const pts = dy
        ? datum.d.map(([x, y], j): [number, number] => (j >= 1 && j <= 4 ? [x, y + dy] : [x, y]))
        : datum.d;
      lines.push({ i, key, pts });
    });
    return lines;
  };

  // Dos grupos de barras vecinas que se solapan (los hijos de una pareja y los que el padre tuvo
  // con otra persona) se cruzan sí o sí, pero según cuál barra quede arriba se cruzan más o menos
  // veces: se prueba el orden contrario y se deja el que cruza menos.
  let lines = build();
  const crossingsOf = (keys: string[]) => {
    const mine = lines.filter((l) => keys.includes(l.key));
    return mine.reduce(
      (sum, l) => sum + countCrossings(l.pts, lines.filter((o) => o !== l).map((o) => o.pts)),
      0,
    );
  };
  const gs = ordered;
  for (let a = 0; a < gs.length; a++) {
    for (let b = a + 1; b < gs.length; b++) {
      const ga = gs[a];
      const gb = gs[b];
      const ya = ga.barY + (offsetOf.get(ga.key) ?? 0);
      const yb = gb.barY + (offsetOf.get(gb.key) ?? 0);
      if (Math.abs(ya - yb) >= 40 || Math.abs(ya - yb) < 1) continue;
      if (ga.maxX < gb.minX - 6 || gb.maxX < ga.minX - 6) continue;
      const before = crossingsOf([ga.key, gb.key]);
      if (!before) continue;
      const offA = offsetOf.get(ga.key) ?? 0;
      const offB = offsetOf.get(gb.key) ?? 0;
      offsetOf.set(ga.key, yb - ga.barY);
      offsetOf.set(gb.key, ya - gb.barY);
      const swapped = build();
      const keep = lines;
      lines = swapped;
      if (crossingsOf([ga.key, gb.key]) >= before) {
        lines = keep;
        offsetOf.set(ga.key, offA);
        offsetOf.set(gb.key, offB);
      }
    }
  }

  // Donde una línea cruza a otra, la horizontal se corta un instante (ver link-jumps.ts).
  for (const l of lines) {
    targets[l.i] = pathWithJumps(l.pts, lines.filter((o) => o !== l).map((o) => o.pts));
  }
  return targets;
}

// Medidas del árbol, en px. Una tarjeta mide CARD_WIDTH de ancho.
const CARD_WIDTH = 250;
/** De una tarjeta a la de al lado (hermanos): deja 70 entre ellas. */
const CARD_PITCH = 320;
/** De una tarjeta a la de su pareja: deja 14 entre ellas. */
const COUPLE_PITCH = 264;
/** Aire extra del lado de afuera de cada rama de ancestros. */
const FAMILY_GAP = 30;
/** De una generación a la siguiente. */
const ROW_PITCH = 184;

/** Palabra corta que se ve junto a la flecha (la que va arriba o abajo de la tarjeta). */
function miniTreeLabel(action: ExpandAction, selfId: string): string {
  if (action.kind === "up" || action.kind === "spouse-up") return "Padres";
  if (action.kind === "down" || action.kind === "kids") return "Hijos";
  // Debajo de un ancestro, «Hermanos» se leía como los hermanos de ESE ancestro, pero abre sus otros hijos
  // (los hermanos de quien está en la línea). Solo es «Hermanos» cuando son los de la propia tarjeta.
  if (action.kind === "siblings") return action.of === selfId ? "Hermanos" : "Otros hijos";
  if (action.kind === "partners") return "Pareja";
  if (action.kind === "recenter") {
    // Un control sin palabra es un ícono mudo: se dice qué hay detrás.
    const { parents, children, spouses } = action.hidden;
    const n = [parents, children, spouses].filter(Boolean).length;
    if (n > 1) return "Más familia";
    if (spouses) return action.partly.spouses ? "Otra pareja" : "Pareja";
    if (children) return action.partly.children ? "Otros hijos" : "Hijos";
    // "Padres" a secas es el que los abre aquí mismo; este cambia de árbol y lo dice.
    if (parents) return "Ir a sus padres";
  }
  return "";
}

/** Lo que se anuncia (a quien usa lector de pantalla) cuando se abre una rama. */
function openedText(action: ExpandAction, name: string, selfId?: string): string {
  if (action.kind === "up" || action.kind === "spouse-up") return `Se mostraron los padres de ${name}.`;
  if (action.kind === "down" || action.kind === "kids") return `Se mostraron los hijos de ${name}.`;
  if (action.kind === "siblings") return action.of === selfId || selfId === undefined ? `Se mostraron los hermanos de ${name}.` : `Se mostraron los otros hijos de ${name}.`;
  if (action.kind === "partners") return `Se mostró la pareja de ${name}.`;
  return "";
}

/** Texto del ícono de "más familia": dice qué va a pasar al hacer clic. */
function miniTreeHint(action: ExpandAction, name: string): string {
  if (action.kind === "up") return `Ver los padres de ${name}`;
  if (action.kind === "down") return `Ver los hijos de ${name}`;
  if (action.kind === "siblings") return `Ver los otros hijos de ${name}`;
  if (action.kind === "partners") return `Ver la pareja de ${name}`;
  if (action.kind === "spouse-up") return `Ver los padres de ${name}`;
  if (action.kind === "recenter") {
    const parts = [
      action.hidden.parents && "sus padres",
      action.hidden.children && (action.partly.children ? "sus otros hijos" : "sus hijos"),
      action.hidden.spouses && (action.partly.spouses ? "su otra pareja" : "su pareja"),
    ].filter((p): p is string => Boolean(p));
    const list = parts.length > 1 ? `${parts.slice(0, -1).join(", ")} y ${parts[parts.length - 1]}` : parts[0];
    return `Centrar el árbol en ${name} para ver a ${list}`;
  }
  return "";
}

// family-chart lee "birth_year_label" literal del campo data; lo derivamos
// acá porque la librería no formatea fechas por nosotros.
function setYearLabels(data: ChartDatum[]) {
  for (const d of data as any[]) {
    const y = d.data.birth_year;
    const dy = d.data.death_year;
    d.data.birth_year_label = y ? (dy ? `${y}–${dy}` : `nació ${y}`) : d.data.is_living ? "" : "falleció";
  }
}

/**
 * En el teléfono "ver todo" deja las tarjetas diminutas e ilegibles: se acerca
 * hasta un tamaño que se lee y se centra en el tronco (con el dedo se puede
 * mover y acercar o alejar). En pantallas anchas no hace nada.
 */
let f3Lib: any = null; // la librería, cargada la primera vez que se dibuja el árbol
const PHONE_MAX_WIDTH = 640;
const PHONE_MIN_SCALE = 0.8;
// Debajo de esta escala las tarjetas dejan de leerse: no se reencuadra el árbol entero, solo se avisa.
const READABLE_FIT_SCALE = 0.8;
const NOTICE_MS = 15000;
function readableOnPhone(chart: any, container: HTMLElement | null, transitionTime: number) {
  if (!container || container.clientWidth >= PHONE_MAX_WIDTH) return;
  const svg = chart.svg as any;
  const tree = chart.store?.getTree?.();
  const main = tree?.data?.[0];
  if (!svg || !main) return;
  const rect = svg.getBoundingClientRect();
  // La vista todavía no llega al "ver todo" (la librería la mueve de forma asíncrona): se calcula contra el árbol entero.
  const fitK = Math.min(rect.width / tree.dim.width, rect.height / tree.dim.height, 1);
  if (fitK >= PHONE_MIN_SCALE) return;
  centerView(chart, container, main, PHONE_MIN_SCALE, transitionTime, true);
}

// En el teléfono la cabecera (dos filas, con su alero) y la barra de abajo tapan parte del lienzo.
// (la pastilla "Padres" sube 36 px sobre su tarjeta: se deja lugar para que no quede bajo el alero)
const PILL_ROOM = 40;
// Lo que tapan la cabecera con su alero (en el teléfono es de dos filas) y la barra de abajo.
const TOP_INSET = { phone: 132 + PILL_ROOM, desktop: 90 + PILL_ROOM };
const BOTTOM_INSET = { phone: 8, desktop: 16 };
// En escritorio la columna de zoom y "Volver a mí" ocupa el borde derecho (48 px + 16 de margen + aire); en el teléfono van en una barra de abajo.
const RIGHT_INSET = { phone: 8, desktop: 72 };

/**
 * Centra la vista en `datum` a la escala dada. En el teléfono centra en la franja que se ve (entre la
 * cabecera y la barra de abajo); con `wholeHeight`, si el árbol alto cabe en esa franja a esa escala,
 * lo centra de arriba abajo para que entren a la vez los padres y los abuelos.
 */
function centerView(chart: any, container: HTMLElement | null, datum: { x: number; y: number }, scale: number, transitionTime: number, wholeHeight = false) {
  const svg = chart?.svg as any;
  if (!svg || !f3Lib) return;
  const rect = svg.getBoundingClientRect();
  const phone = Boolean(container && container.clientWidth < PHONE_MAX_WIDTH);
  const device = phone ? "phone" : "desktop";
  const bandTop = Math.max(0, TOP_INSET[device] - rect.top);
  const bandBottom = Math.min(rect.height, window.innerHeight - BOTTOM_INSET[device] - rect.top);
  let y = datum.y;
  const nodes = (chart.store?.getTree?.()?.data ?? []) as { y: number }[];
  if (wholeHeight && nodes.length) {
    const ys = nodes.map((n) => n.y);
    const top = Math.min(...ys);
    const bottom = Math.max(...ys);
    // Una tarjeta mide 104 de alto: el árbol ocupa de (top - 52) a (bottom + 52).
    if ((bottom - top + 104) * scale <= bandBottom - bandTop) y = (top + bottom) / 2;
  }
  f3Lib.handlers.cardToMiddle({
    datum: { x: datum.x, y },
    svg,
    svg_dim: { width: rect.width - RIGHT_INSET[device], height: bandTop + bandBottom },
    scale,
    transition_time: transitionTime,
  });
}

/**
 * "Ver todo" sin pasarse: si el árbol entero cabe a una escala que se lee, se encuadra completo; si no,
 * se deja a esa escala mínima centrado en el tronco (con el dedo o el ratón se ve el resto).
 * Devuelve false cuando no cupo todo.
 */
function fitReadable(chart: any, container: HTMLElement | null, transitionTime: number): boolean {
  const svg = chart?.svg as any;
  const tree = chart?.store?.getTree?.();
  const main = tree?.data?.[0];
  if (!svg || !tree || !main || !f3Lib) {
    chart?.updateTree?.({ tree_position: "fit" });
    return true;
  }
  const rect = svg.getBoundingClientRect();
  const fitK = Math.min(rect.width / tree.dim.width, rect.height / tree.dim.height, 1);
  const minScale = container && container.clientWidth < PHONE_MAX_WIDTH ? PHONE_MIN_SCALE : READABLE_FIT_SCALE;
  if (fitK >= minScale) {
    chart.updateTree({ tree_position: "fit" });
    return true;
  }
  centerView(chart, container, main, minScale, transitionTime);
  return false;
}

export default function FamilyTree({ data, mainId, line = null, version, resetKey = 0, controlsRef, onSelectPerson, selectedId = null, onCenterVisibility, onRecenter, onAddRelative, hiddenRelatives = null, onShowAll, ownCollapsed = null, onOpenOwn }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<any>(null);
  const lineRef = useRef<string[] | null>(line);
  lineRef.current = line;
  const onSelectRef = useRef(onSelectPerson);
  onSelectRef.current = onSelectPerson;
  const onCenterVisibilityRef = useRef(onCenterVisibility);
  onCenterVisibilityRef.current = onCenterVisibility;
  const selectedRef = useRef(selectedId);
  selectedRef.current = selectedId;
  const onRecenterRef = useRef(onRecenter);
  onRecenterRef.current = onRecenter;
  const hiddenRef = useRef(hiddenRelatives);
  hiddenRef.current = hiddenRelatives;
  const onShowAllRef = useRef(onShowAll);
  onShowAllRef.current = onShowAll;
  const ownRef = useRef(ownCollapsed);
  ownRef.current = ownCollapsed;
  const onOpenOwnRef = useRef(onOpenOwn);
  onOpenOwnRef.current = onOpenOwn;
  const onAddRelativeRef = useRef(onAddRelative);
  onAddRelativeRef.current = onAddRelative;
  // Abrir una rama puede dejar fuera de la vista a la persona central: se reencuadra o se avisa.
  const [notice, setNotice] = useState<null | "offscreen" | "big">(null);
  const [announcement, setAnnouncement] = useState("");
  const viewTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // El "tronco" es la persona que fijamos como centro del árbol (mainId).
  // Para cada tronco recordamos qué ramas se abrieron a mano, así al volver
  // a un tronco anterior el árbol reaparece tal como se había dejado.
  const expandedByTrunkRef = useRef(new Map<string, Expanded>());
  const lastMainIdRef = useRef<string | null>(null);

  // Las líneas se redibujan en cada clic/transición de la librería, así que
  // esto corre todo el tiempo mientras el árbol está en pantalla (no solo
  // tras un clic puntual). El costo es mínimo: por cuadro, solo compara el
  // atributo `d` ya puesto contra el que queremos y no toca nada si ya
  // coincide (ver straightenLinks arriba).
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      if (containerRef.current) straightenLinks(containerRef.current);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const showNotice = (kind: "offscreen" | "big") => {
    setNotice(kind);
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = setTimeout(() => setNotice(null), NOTICE_MS);
  };
  // "Ver todo": el árbol entero si se lee; si no, a la escala mínima legible y con un aviso.
  const fitView = () => {
    const chart = chartRef.current;
    if (!chart) return;
    if (fitReadable(chart, containerRef.current, 400)) setNotice(null);
    else showNotice("big");
    onCenterVisibilityRef.current?.(true);
  };

  // Teclado: Enter o Espacio sobre una tarjeta o uno de sus controles hace lo mismo que tocarlos.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      const target = e.target as HTMLElement | null;
      if (!target?.matches?.(".card, .card-add, .mini-tree, .card-collapse, .card-sibs, .card-fold")) return;
      e.preventDefault();
      if (target.matches(".card")) (target.querySelector<HTMLElement>(".card-inner") ?? target).click();
      else target.click();
    };
    el.addEventListener("keydown", onKey);
    return () => {
      el.removeEventListener("keydown", onKey);
      if (viewTimerRef.current) clearTimeout(viewTimerRef.current);
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const f3 = await import("family-chart");
      f3Lib = f3;
      if (cancelled || !containerRef.current) return;

      const chart = f3.createChart(containerRef.current, data as any);
      chartRef.current = chart;
      // Fase 2 es solo lectura: no mostramos las tarjetas "+" de agregar
      // pariente que family-chart ofrece por defecto (eso llega en fase 3).
      chart.setSingleParentEmptyCard(false);

      // Tarjetas más anchas y con más separación: con nombres y apellidos
      // compuestos (frecuentes en este árbol) el tamaño por defecto los corta.
      // Entre dos hermanos queda un espacio claro; una pareja, en cambio, va
      // casi pegada (COUPLE_PITCH) para que se lea como un grupo, y dos
      // familias distintas que quedan vecinas llevan aire extra (FAMILY_GAP).
      chart.setCardXSpacing(CARD_PITCH);
      chart.setCardYSpacing(ROW_PITCH);
      // Hermanos de mayor a menor edad (por año de nacimiento, o el estimado).
      // Con varias parejas, cada grupo de hijos queda bajo su madre/padre (ver makeChildSort).
      let sortIndex = new Map<string, LayoutDatum>();
      const childSort = makeChildSort((id) => {
        if (sortIndex.size !== (data as any[]).length) sortIndex = new Map((data as any[]).map((d) => [d.id, d]));
        return sortIndex.get(id);
      });
      chart.setSortChildrenFunction((a, b) => childSort(a as never, b as never));

      const expandedFor = (trunkId: string): Expanded => {
        const byTrunk = expandedByTrunkRef.current;
        let expanded = byTrunk.get(trunkId);
        if (!expanded) {
          expanded = emptyExpanded();
          byTrunk.set(trunkId, expanded);
        }
        // Un árbol abierto antes de una actualización (recarga en caliente)
        // conserva ramas guardadas sin los conjuntos nuevos.
        expanded.kids ??= new Set();
        return expanded;
      };
      const currentExpanded = () => expandedFor(chart.store.getMainId() as string);

      // Con 251 personas, mostrar el árbol completo de una persona muy
      // conectada satura la pantalla. Arrancamos mostrando solo 2
      // generaciones hacia arriba y hacia abajo del tronco, y cada rama se
      // abre por separado. No usamos setAncestryDepth/setProgenyDepth de la
      // librería porque ese límite es global: al subirlo para ver los padres
      // de una persona se abrían los de todos los ancestros de su nivel.
      // La raíz de la jerarquía que llega acá es el tronco.
      chart.setModifyTreeHierarchy((root: any, isAncestry: boolean) => {
        const expanded = expandedFor(root.data.id);
        const line = lineRef.current;
        if (!isAncestry && line && line[0] === root.data.id) pruneToLine(root, DEFAULT_DEPTH, expanded.down, line);
        else pruneHierarchy(root, DEFAULT_DEPTH, isAncestry ? expanded.up : expanded.down);
      });

      // Ids de las personas que el árbol calculado tiene en pantalla.
      let idsOfTree: unknown = null;
      let ids = new Set<string>();
      const visibleIds = () => {
        const tree = chart.store.getTree() as any;
        if (tree !== idsOfTree) {
          idsOfTree = tree;
          ids = new Set<string>((tree?.data ?? []).map((n: any) => n.data.id));
        }
        return ids;
      };
      // Para alguien fuera de la línea directa (un hermano agregado, o una
      // pareja a la que ya se le mostraron sus padres): ¿hay más hijos de
      // esos mismos padres que todavía no están en pantalla? `d.parents`
      // son las tarjetas que le puso `layoutAncestry`, con los datos
      // completos de cada padre (incluida su lista de hijos).
      const siblingsHiddenFor = (d: any): boolean => {
        const parents = d.parents as any[] | undefined;
        if (!parents?.length) return false;
        const visible = visibleIds();
        return parents.some((p) =>
          (p.data.rels.children ?? []).some((cid: string) => cid !== d.data.id && !visible.has(cid)),
        );
      };
      const actionFor = (d: any) => decideExpand({ ...d, siblingsHidden: siblingsHiddenFor(d) }, visibleIds(), currentExpanded());

      // La librería no dibuja a los hermanos de la línea directa (los otros
      // hijos de un ancestro). Justo después de que calcula el árbol y antes
      // de que lo pinte, agregamos esas tarjetas y reacomodamos a los
      // ancestros para hacerles lugar (ver tree-layout.ts).
      // `data` crece cuando se agrega a alguien desde una tarjeta: el índice
      // se rearma si cambió la cantidad.
      let byId = new Map<string, LayoutDatum>();
      chart.setBeforeUpdate(() => {
        const tree = chart.store.getTree() as any;
        if (!tree) return;
        if (byId.size !== data.length) byId = new Map((data as any[]).map((d) => [d.id, d]));
        const { node_separation, level_separation } = chart.store.state as any;
        layoutAncestry(tree.data, {
          byId,
          sibsOpen: expandedFor(tree.main_id).sibs,
          partnersOpen: expandedFor(tree.main_id).partners,
          spousesUpOpen: expandedFor(tree.main_id).spousesUp,
          kidsOpen: expandedFor(tree.main_id).kids,
          separation: node_separation,
          familyGap: FAMILY_GAP,
          levelSeparation: level_separation,
        });
        tightenCouples(tree.data, node_separation, COUPLE_PITCH);
        idsOfTree = null;
        const visible = visibleIds();
        for (const node of tree.data) node.all_rels_displayed = allRelativesDisplayed(node, visible);
        tree.dim = treeDimensions(tree.data, node_separation, level_separation);
      });

      // Redibuja sin que la tarjeta en la que se hizo clic se mueva de su
      // lugar en pantalla: al abrir una rama el árbol se ensancha y las
      // tarjetas se corren, así que se desplaza la vista lo mismo en sentido
      // contrario. En un árbol grande, perder de vista la tarjeta recién
      // tocada obliga a buscarla de nuevo.
      // Tras abrir una rama, ¿sigue a la vista la persona central? Si no, y el
      // árbol entero cabe en un tamaño legible, se encuadra todo; si no cabe,
      // un aviso con "Ver todo" evita que parezca que su gente desapareció.
      const checkMainInView = () => {
        const box = containerRef.current?.getBoundingClientRect();
        const main = containerRef.current?.querySelector<HTMLElement>(".card-main");
        const tree = chart.store.getTree() as any;
        if (!box || !main || !tree) return;
        const r = main.getBoundingClientRect();
        const HEADER = box.width < PHONE_MAX_WIDTH ? 132 : 90; // la cabecera (en el teléfono, de dos filas) y su alero de tejas flotan sobre el árbol
        const inView = r.left >= box.left && r.right <= box.right && r.top >= box.top + HEADER && r.bottom <= box.bottom;
        onCenterVisibilityRef.current?.(inView);
        if (inView) return;
        const svg = chart.svg.getBoundingClientRect();
        const fitK = Math.min(svg.width / tree.dim.width, svg.height / tree.dim.height, 1);
        if (fitK >= READABLE_FIT_SCALE) {
          chart.updateTree({ tree_position: "fit" });
          onCenterVisibilityRef.current?.(true);
          return;
        }
        showNotice("offscreen");
      };
      // Si al abrir una rama las pastillas o tarjetas de arriba quedaron bajo la cabecera (y su alero),
      // se baja la vista lo justo para que se vean y se puedan tocar.
      const nudgeBelowHeader = () => {
        const box = containerRef.current?.getBoundingClientRect();
        const view = (chart.svg.parentNode as any)?.__zoom as { k: number; x: number; y: number } | undefined;
        if (!box || !view) return;
        const headerBottom = box.top + (box.width < PHONE_MAX_WIDTH ? 132 : 90);
        const tops = [...(containerRef.current?.querySelectorAll<HTMLElement>(".card, .mini-tree[data-dir=\"up\"]") ?? [])].map(
          (el) => el.getBoundingClientRect().top,
        );
        if (!tops.length) return;
        const shift = headerBottom + 6 - Math.min(...tops);
        if (shift <= 0) return;
        const y = view.y + shift;
        (f3 as any).handlers.cardToMiddle({
          datum: { x: 0, y: 0 },
          svg: chart.svg,
          svg_dim: { width: 2 * view.x, height: 2 * y },
          scale: view.k,
          transition_time: 250,
        });
      };
      // Tras abrir una rama, las tarjetas nuevas pueden haber quedado fuera de la pantalla (p. ej. los padres
      // de una pareja caen al otro lado de la familia): solo se veía una línea que se iba. Se corre la vista lo
      // justo para que entren, sin sacar de la pantalla a la persona recién tocada.
      const revealNewCards = (newIds: Set<string>, anchorId: string): boolean => {
        const box = containerRef.current?.getBoundingClientRect();
        const view = (chart.svg.parentNode as any)?.__zoom as { k: number; x: number; y: number } | undefined;
        if (!box || !view || !newIds.size) return false;
        const phone = box.width < PHONE_MAX_WIDTH;
        const MARGIN = 16;
        const top = box.top + (phone ? 132 : 90) + MARGIN;
        const bottom = box.bottom - MARGIN;
        const left = box.left + MARGIN;
        // En pantalla ancha, a la derecha flotan el zoom y los botones «Solo mi familia» / «Volver a mí».
        const right = box.right - (phone ? RIGHT_INSET.phone : 180) - MARGIN;
        let minL = Infinity, maxR = -Infinity, minT = Infinity, maxB = -Infinity;
        let anchor: DOMRect | null = null;
        containerRef.current?.querySelectorAll<HTMLElement>(".card_cont").forEach((el) => {
          const id = (el as any).__data__?.data?.id as string | undefined;
          if (!id) return;
          const r = el.querySelector(".card")?.getBoundingClientRect();
          if (!r) return;
          if (id === anchorId) anchor = r;
          if (!newIds.has(id)) return;
          minL = Math.min(minL, r.left); maxR = Math.max(maxR, r.right);
          minT = Math.min(minT, r.top); maxB = Math.max(maxB, r.bottom);
        });
        if (!Number.isFinite(minL)) return false;
        // Lo nuevo y la tarjeta tocada, juntos: si caben a la vez, se encuadran los dos.
        const a = anchor as DOMRect | null;
        if (a) {
          minL = Math.min(minL, a.left); maxR = Math.max(maxR, a.right);
          minT = Math.min(minT, a.top); maxB = Math.max(maxB, a.bottom);
        }
        const dx = revealShift(left, right, minL, maxR, a && { start: a.left, end: a.right });
        const dy = revealShift(top, bottom, minT, maxB, a && { start: a.top, end: a.bottom });
        if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return false;
        (f3 as any).handlers.cardToMiddle({
          datum: { x: 0, y: 0 },
          svg: chart.svg,
          svg_dim: { width: 2 * (view.x + dx), height: 2 * (view.y + dy) },
          scale: view.k,
          transition_time: (chart.store.state as any).transition_time,
        });
        return true;
      };
      // Tras plegar, las filas de arriba desaparecen y la tarjeta tocada sigue en su lugar: quedaba media pantalla
      // vacía y su gente cortada abajo. Se sube la vista lo justo, o se reencuadra si había quedado muy chica.
      // Devuelve true si movió la vista (hay que esperar a que llegue antes de revisar qué quedó a la vista).
      const closeGap = (): boolean => {
        const box = containerRef.current?.getBoundingClientRect();
        const view = (chart.svg.parentNode as any)?.__zoom as { k: number; x: number; y: number } | undefined;
        if (!box || !view) return false;
        if (view.k < READABLE_FIT_SCALE) {
          fitView();
          return true;
        }
        const phone = box.width < PHONE_MAX_WIDTH;
        const rects = [...(containerRef.current?.querySelectorAll<HTMLElement>(".card") ?? [])].map((el) => el.getBoundingClientRect());
        if (!rects.length) return false;
        const spare = Math.min(...rects.map((r) => r.top)) - (box.top + TOP_INSET[phone ? "phone" : "desktop"]);
        const cut = Math.max(...rects.map((r) => r.bottom)) + PILL_ROOM - box.bottom;
        const up = Math.min(spare, cut);
        if (up <= 1) return false;
        (f3 as any).handlers.cardToMiddle({
          datum: { x: 0, y: 0 },
          svg: chart.svg,
          svg_dim: { width: 2 * view.x, height: 2 * (view.y - up) },
          scale: view.k,
          transition_time: 300,
        });
        return true;
      };
      const updateKeepingInPlace = (d: any, folding = false) => {
        const beforeIds = new Set(visibleIds());
        keepInPlace(d);
        setNotice(null);
        if (viewTimerRef.current) clearTimeout(viewTimerRef.current);
        const transition = (chart.store.state as any).transition_time as number;
        // Cuando termina la transición de la vista.
        viewTimerRef.current = setTimeout(() => {
          const newIds = new Set([...visibleIds()].filter((id) => !beforeIds.has(id)));
          const moved = revealNewCards(newIds, d.data.id);
          const check = () => {
            nudgeBelowHeader();
            checkMainInView();
          };
          const settle = () => {
            if (folding && closeGap()) viewTimerRef.current = setTimeout(check, 460);
            else check();
          };
          if (moved) viewTimerRef.current = setTimeout(settle, transition + 60);
          else settle();
        }, transition + 60);
      };
      const keepInPlace = (d: any) => {
        const before = { x: d.x, y: d.y };
        chart.updateTree({ tree_position: "inherit" });
        const tree = chart.store.getTree() as any;
        const after = tree?.data.find(
          (n: any) => n.data.id === d.data.id && Boolean(n.spouse) === Boolean(d.spouse),
        );
        // d3-zoom guarda la transformación actual en `__zoom` del elemento
        // que escucha el zoom (el contenedor del svg).
        const view = (chart.svg.parentNode as any)?.__zoom as { k: number; x: number; y: number } | undefined;
        if (!after || !view) return;
        const dx = after.x - before.x;
        const dy = after.y - before.y;
        if (!dx && !dy) return;
        const x = view.x - view.k * dx;
        const y = view.y - view.k * dy;
        // cardToMiddle es la única función de la librería que mueve la vista
        // a una posición dada; se le pide "centrar el punto (0,0)" en un
        // lienzo cuyo centro es justo el desplazamiento que queremos.
        (f3 as any).handlers.cardToMiddle({
          datum: { x: 0, y: 0 },
          svg: chart.svg,
          svg_dim: { width: 2 * x, height: 2 * y },
          scale: view.k,
          transition_time: (chart.store.state as any).transition_time,
        });
      };

      const card = chart
        .setCardHtml()
        // family-chart arma la tarjeta con innerHTML: cada texto se escapa antes, para que un nombre
        // o un lugar con "<" no se interprete como HTML (sería un script ejecutándose en el navegador de otros).
        .setCardDisplay([
          (d: any) => escapeHtml([d.data?.first_name, d.data?.last_name].filter(Boolean).join(" ")),
          (d: any) => escapeHtml(d.data?.birth_year_label ?? ""),
          (d: any) => escapeHtml(d.data?.cemetery_label ?? ""),
        ] as any)
        .setOnCardClick((e: Event, d: any) => {
          // Los botones de la tarjeta ("Padres", "Hijos"…) viven dentro de ella,
          // así que su clic llega acá también. Cada cosa hace una sola: los
          // botones abren ramas y el resto de la tarjeta solo abre la ficha.
          // El "+" también vive dentro de la tarjeta: solo abre su menú.
          const addButton = (e.target as Element | null)?.closest?.(".card-add");
          if (addButton) {
            onAddRelativeRef.current?.(d.data.id, addButton.getBoundingClientRect());
            return;
          }
          // «Ocultar padres»: vuelve a plegar lo que se abrió arriba de esta tarjeta, de a una rama.
          const foldButton = (e.target as Element | null)?.closest?.(".card-fold");
          if (foldButton) {
            const byId = new Map<string, any>(data.map((x: any) => [x.id as string, x]));
            collapseParents(currentExpanded(), d.data.id, (id) => (byId.get(id)?.rels?.parents ?? []) as string[]);
            setAnnouncement(`Se ocultaron los padres de ${d.data.data.label}.`);
            updateKeepingInPlace(d, true);
            return;
          }
          // «Hermanos»: sus padres ya están a la vista pero sus hermanos no; se abren sin tocar nada más.
          const sibsButton = (e.target as Element | null)?.closest?.(".card-sibs");
          if (sibsButton) {
            setAnnouncement(openedText({ kind: "siblings", of: d.data.id } as ExpandAction, d.data.data.label, d.data.id));
            currentExpanded().sibs.add(d.data.id);
            updateKeepingInPlace(d);
            return;
          }
          // "Comprimir": oculta de nuevo a los hermanos desplegados al lado.
          const collapseButton = (e.target as Element | null)?.closest?.(".card-collapse");
          if (collapseButton) {
            const nodes = ((chart.store.getTree() as any)?.data ?? []) as any[];
            collapseSiblings(currentExpanded(), d.data.id, shownSiblings(d, nodes, currentExpanded()));
            updateKeepingInPlace(d, true);
            return;
          }
          const onMiniTree = Boolean((e.target as Element | null)?.closest?.(".mini-tree"));
          if (!onMiniTree) {
            // Leer una ficha no mueve el árbol: abrir una rama al mismo tiempo dejaba a la persona fuera de la vista.
            onSelectRef.current(d.data.id);
            return;
          }

          const action = actionFor(d);
          const expanded = currentExpanded();
          if (action.kind === "up") {
            // Se abren sus padres, pero no sus hermanos: esos quedan a un toque, con el botón «Hermanos»
            // al costado de su tarjeta (sin él, abrir a los padres llenaba la fila de gente que no se pidió).
            setAnnouncement(openedText(action, d.data.data.label));
            expanded.up.add(d.data.id);
            updateKeepingInPlace(d);
          } else if (action.kind === "down") {
            setAnnouncement(openedText(action, d.data.data.label));
            expanded.down.add(d.data.id);
            updateKeepingInPlace(d);
          } else if (action.kind === "partners") {
            // La pareja de un hermano: aparece a su lado, en el mismo árbol.
            setAnnouncement(openedText(action, d.data.data.label));
            expanded.partners.add(d.data.id);
            updateKeepingInPlace(d);
          } else if (action.kind === "kids") {
            // Los hijos de un hermano: aparecen en la fila de abajo, bajo él
            // y su pareja, sin cambiar de árbol (ver layoutAncestry).
            setAnnouncement(openedText(action, d.data.data.label));
            expanded.kids.add(d.data.id);
            updateKeepingInPlace(d);
          } else if (action.kind === "spouse-up") {
            // Los padres de su pareja: aparecen a su lado, sin mover el
            // árbol (ver layoutAncestry).
            setAnnouncement(openedText(action, d.data.data.label));
            expanded.spousesUp.add(d.data.id);
            updateKeepingInPlace(d);
          } else if (action.kind === "siblings") {
            // Los otros hijos de un ancestro: aparecen al lado del hijo que
            // ya estaba en pantalla.
            setAnnouncement(openedText(action, d.data.data.label, d.data.id));
            expanded.sibs.add(action.of);
            updateKeepingInPlace(d);
          } else if (action.kind === "recenter") {
            // Familia que no se puede dibujar desde este tronco (los padres
            // de un cónyuge, otra pareja, los hijos de un hermano). Solo el
            // ícono cambia el tronco; abrir una ficha nunca mueve el árbol.
            onRecenterRef.current(d.data.id);
          }
          // La pastilla que se tocó puede desaparecer: el foco vuelve a la tarjeta, no al cuerpo de la página.
          if (action.kind !== "none" && action.kind !== "recenter") {
            const cardEl = (e.target as Element | null)?.closest?.(".card") as HTMLElement | null;
            setTimeout(() => cardEl?.isConnected && cardEl.focus({ preventScroll: true }), 0);
          }
        })
        .setOnCardUpdate(function (this: HTMLElement, d: any) {
          // Muerte infantil: silueta de niño/a en vez de adulto (ver globals.css,
          // clase .card-child combinada con .card-male/.card-female).
          this.querySelector(".card")?.classList.toggle("card-child", Boolean(d.data.data.is_child));
          // La ficha de esta persona está abierta.
          this.querySelector(".card")?.classList.toggle("card-selected", d.data.id === selectedRef.current);

          // «Hay un documento por revisar» (se prende en la ficha): borde ámbar y una insignia.
          const review = Boolean(d.data.data.needs_review);
          this.querySelector(".card")?.classList.toggle("card-review", review);
          {
            const el = this.querySelector(".card");
            let flag = el?.querySelector<HTMLElement>(".card-review-flag") ?? null;
            if (el && review && !flag) {
              flag = document.createElement("div");
              flag.className = "card-review-flag";
              flag.setAttribute("title", "Hay un documento por revisar (ábrelo en la ficha)");
              flag.setAttribute("aria-label", "Hay un documento por revisar");
              el.appendChild(flag);
            } else if (!review) {
              flag?.remove();
            }
          }

          // Tiene fotos de actas: se dice en la tarjeta; al tocarla, la ficha las muestra.
          {
            const el = this.querySelector(".card");
            const n = Number(d.data.data.photo_count ?? 0);
            let badge = el?.querySelector<HTMLElement>(".card-photos") ?? null;
            if (el && n > 0) {
              if (!badge) {
                badge = document.createElement("div");
                badge.className = "card-photos";
                el.appendChild(badge);
              }
              badge.textContent = n === 1 ? "1 foto" : `${n} fotos`;
            } else {
              badge?.remove();
            }
          }

          // Teoría: arriba de un vínculo sin acta. Otro color, para no confundirlo con lo que sí está probado.
          this.querySelector(".card")?.classList.toggle("card-theory", Boolean(d.data.data.theory));

          // Expareja de quien está al lado: la tarjeta se apaga un poco (la línea punteada ya lo dice, esto lo refuerza).
          {
            const el = this.querySelector(".card");
            const main = d.spouse as { data?: { data?: { divorced_from?: string[] } } } | undefined;
            el?.classList.toggle("card-ex", Boolean(main?.data?.data?.divorced_from?.includes(d.data.id)));
          }

          // «Solo mi familia»: esta persona tiene familiares fuera de la vista. Un botón lo dice y abre el
          // árbol completo centrado en ella (si no, un primo parecería no tener hijos).
          {
            const el = this.querySelector(".card");
            const n = hiddenRef.current?.get(d.data.id) ?? 0;
            let more = el?.querySelector<HTMLElement>(".card-more") ?? null;
            if (el && n > 0) {
              if (!more) {
                more = document.createElement("div");
                more.className = "card-more";
                more.setAttribute("role", "button");
                more.setAttribute("tabindex", "0");
                const open = (ev: Event) => {
                  ev.stopPropagation();
                  ev.preventDefault();
                  const who = more!.dataset.id ?? "";
                  if (ownRef.current?.id === who) onOpenOwnRef.current?.();
                  else onShowAllRef.current?.(who);
                };
                more.addEventListener("click", open);
                more.addEventListener("keydown", (ev) => {
                  if ((ev as KeyboardEvent).key === "Enter" || (ev as KeyboardEvent).key === " ") open(ev);
                });
                el.appendChild(more);
              }
              more.dataset.id = d.data.id;
              const own = ownRef.current?.id === d.data.id ? ownRef.current : null;
              more.textContent = own ? own.label : moreRelativesText(n);
              more.setAttribute(
                "aria-label",
                own ? `${own.label} de ${d.data.data.label}` : `${d.data.data.label} tiene ${n} familiares más. Ver el árbol completo`,
              );
            } else {
              more?.remove();
            }
          }

          // El "+" para agregarle un familiar (solo si quien entró puede editar).
          const cardEl = this.querySelector(".card");
          // Con teclado: la tarjeta y cada uno de sus controles reciben el foco (Enter o Espacio los activa).
          if (cardEl) {
            cardEl.setAttribute("tabindex", "0");
            cardEl.setAttribute("role", "group");
            const sexWord = d.data.data.gender === "F" ? "Mujer" : "Hombre";
            const isCenter = d.data.id === chart.store.getMainId();
            const photos = Number(d.data.data.photo_count ?? 0);
            const photoWords = photos ? `, ${photos === 1 ? "1 foto" : `${photos} fotos`} de actas` : "";
            cardEl.setAttribute("aria-label", `${d.data.data.label}, ${sexWord}${isCenter ? ", centro del árbol" : ""}${photoWords}. Pulsa Enter para abrir su ficha.`);
          }
          if (cardEl && onAddRelativeRef.current && !cardEl.querySelector(".card-add")) {
            const add = document.createElement("div");
            add.className = "card-add";
            add.setAttribute("role", "button");
            add.setAttribute("tabindex", "0");
            add.setAttribute("aria-haspopup", "menu");
            add.setAttribute("aria-label", `Agregar un familiar de ${d.data.data.label}`);
            add.setAttribute("title", "Agregar hijo, hermano, padre o madre, o pareja");
            cardEl.appendChild(add);
          }

          // "Comprimir": solo en la tarjeta que tiene hermanos desplegados.
          if (cardEl) {
            const nodes = ((chart.store.getTree() as any)?.data ?? []) as any[];
            const shown = shownSiblings(d, nodes, currentExpanded());
            let collapse = cardEl.querySelector<HTMLElement>(".card-collapse");
            if (!shown.length) {
              collapse?.remove();
            } else {
              if (!collapse) {
                collapse = document.createElement("div");
                collapse.className = "card-collapse";
                collapse.setAttribute("role", "button");
                collapse.setAttribute("tabindex", "0");
                cardEl.appendChild(collapse);
              }
              collapse.setAttribute("data-side", siblingsSide(d, shown));
              const label = `Comprimir a los hermanos de ${d.data.data.label}`;
              collapse.setAttribute("title", label);
              collapse.setAttribute("aria-label", label);
            }
          }

          // «Hermanos»: alguien de la línea directa cuyos padres están a la vista pero cuyos hermanos no. Sin esto,
          // sus hermanos solo se abrían junto con los padres y, con los padres ya abiertos, no había cómo verlos.
          if (cardEl) {
            const inLine = Boolean(d.is_ancestry) || (!d.spouse && !d.sibling && !d.kid);
            const canShow = inLine && siblingsHiddenFor(d) && !currentExpanded().sibs.has(d.data.id);
            let sibs = cardEl.querySelector<HTMLElement>(".card-sibs");
            if (!canShow) {
              sibs?.remove();
            } else {
              if (!sibs) {
                sibs = document.createElement("div");
                sibs.className = "card-sibs";
                sibs.setAttribute("role", "button");
                sibs.setAttribute("tabindex", "0");
                sibs.textContent = "Hermanos";
                cardEl.appendChild(sibs);
              }
              sibs.setAttribute("data-side", expandDirection({ kind: "siblings", of: d.data.id } as ExpandAction, d) === "left" ? "left" : "right");
              const label = `Ver los hermanos de ${d.data.data.label}`;
              sibs.setAttribute("title", label);
              sibs.setAttribute("aria-label", label);
            }
          }

          // «Ocultar padres»: sus padres se abrieron con un toque (no son parte de la vista de partida), así que se pueden volver a plegar.
          if (cardEl) {
            const ex = currentExpanded();
            const parentIds = ((d.data.rels?.parents ?? []) as string[]);
            const canFold = (ex.up.has(d.data.id) || ex.spousesUp.has(d.data.id)) && parentIds.some((pid) => visibleIds().has(pid));
            let fold = cardEl.querySelector<HTMLElement>(".card-fold");
            if (!canFold) {
              fold?.remove();
            } else {
              if (!fold) {
                fold = document.createElement("div");
                fold.className = "card-fold";
                fold.setAttribute("role", "button");
                fold.setAttribute("tabindex", "0");
                fold.textContent = "Ocultar padres";
                cardEl.appendChild(fold);
              }
              const label = `Ocultar los padres de ${d.data.data.label}`;
              fold.setAttribute("title", label);
              fold.setAttribute("aria-label", label);
            }
          }

          const mini = this.querySelector(".mini-tree");
          this.classList.toggle("tiene-mas", Boolean(this.querySelector(".card-more")));
          if (!mini) return;
          const action = actionFor(d);
          const hint = miniTreeHint(action, d.data.data.label);
          // Dónde va el control y hacia dónde apunta: hacia donde aparece lo
          // que abre (ver globals.css).
          mini.setAttribute("data-dir", expandDirection(action, d) ?? "recenter");
          mini.setAttribute("title", hint);
          mini.setAttribute("role", "button");
          mini.setAttribute("tabindex", "0");
          mini.setAttribute("aria-label", hint);
          // La palabra a la vista (en táctil no hay tooltip): "Padres" o "Hijos" junto a la flecha.
          let word = mini.querySelector<HTMLElement>(".mini-label");
          if (!word) {
            word = document.createElement("span");
            word.className = "mini-label";
            word.setAttribute("aria-hidden", "true");
            mini.appendChild(word);
          }
          word.textContent = miniTreeLabel(action, d.data.id);
        });

      setYearLabels(data);

      // Sin fotos por ahora (fase 0 pendiente: los enlaces de MyHeritage están
      // vencidos). "rect" muestra solo texto, sin ícono de imagen rota.
      card.setStyle("rect").setCardDim({ w: CARD_WIDTH, h: 104, height_auto: false });

      // Ícono pequeño en las tarjetas que tienen más familia de la que se
      // ve: la señal visual de que se puede abrir haciendo clic ahí.
      card.setMiniTree(true);

      chart.setOrientationVertical();
      if (mainId) {
        chart.updateMainId?.(mainId);
        lastMainIdRef.current = mainId;
      }

      // La primera carga no debe animarse de a poco (se sentía lenta con 251
      // personas apareciendo en cascada): aparece de inmediato y recién desde
      // ahí quedan activas las transiciones, más cortas, para los clics.
      chart.setTransitionTime(0);
      chart.updateTree({ initial: true, tree_position: "fit" });
      readableOnPhone(chart, containerRef.current, 0);
      chart.setTransitionTime(400);
    })();

    return () => {
      cancelled = true;
      if (containerRef.current) containerRef.current.innerHTML = "";
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  // mainId solo cambia por una acción explícita (buscador, un enlace del
  // panel, el ícono de "más familia" o "volver"): ahí sí vale la pena volver
  // a centrar. Las ramas abiertas de ese tronco, si las había, se conservan.
  useEffect(() => {
    if (!chartRef.current || !mainId || mainId === lastMainIdRef.current) return;
    lastMainIdRef.current = mainId;
    chartRef.current.updateMainId?.(mainId);
    // Con la línea hasta quien mira, el árbol queda largo hacia abajo: se
    // encuadra entero para que se vea todo el camino.
    if (lineRef.current) fitView();
    else {
      // Centrar solo a la persona dejaba a sus abuelos bajo la cabecera: se centra el alto que cabe en la franja libre.
      const chart = chartRef.current;
      chart.updateTree({ tree_position: "inherit" });
      const main = chart.store?.getTree?.()?.data?.[0];
      const phone = Boolean(containerRef.current && containerRef.current.clientWidth < PHONE_MAX_WIDTH);
      if (main) centerView(chart, containerRef.current, main, phone ? PHONE_MIN_SCALE : 1, 400, true);
    }
  }, [mainId]);

  // "Archivo Zamora Balcázar" (el título): se cierran todas las ramas que se abrieron a mano
  // y el árbol vuelve a verse entero, centrado, como al entrar.
  const firstResetRef = useRef(true);
  useEffect(() => {
    if (firstResetRef.current) {
      firstResetRef.current = false;
      return;
    }
    const chart = chartRef.current;
    if (!chart) return;
    expandedByTrunkRef.current.clear();
    if (mainId) {
      lastMainIdRef.current = mainId;
      chart.updateMainId?.(mainId);
    }
    fitView();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetKey]);

  // Se editó una persona: sus datos ya cambiaron en `data` (el mismo objeto
  // que usa el árbol), solo falta volver a pintar las tarjetas, sin mover la vista.
  useEffect(() => {
    if (!chartRef.current || version === 0) return;
    setYearLabels(data);
    chartRef.current.updateTree({ tree_position: "inherit" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version]);

  // Se abrió (o cambió) la ficha de alguien: se marca su tarjeta y, si el panel de la derecha la taparía,
  // se corre la vista lo justo para que siga a la vista. En el teléfono el panel ocupa todo el ancho: no se mueve nada.
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;
    chart.updateTree({ tree_position: "inherit" });
    if (!selectedId) return;
    const timer = setTimeout(() => {
      const el = containerRef.current?.querySelector<HTMLElement>(".card-selected");
      const view = (chart.svg?.parentNode as any)?.__zoom as { k: number; x: number; y: number } | undefined;
      if (!el || !view || !f3Lib || window.innerWidth < 640) return;
      const panelWidth = window.innerWidth >= 1024 ? 640 : 544;
      const free = window.innerWidth - panelWidth - 24;
      const r = el.getBoundingClientRect();
      let dx = 0;
      if (r.right > free) dx = free - r.right;
      else if (r.left < 16) dx = 16 - r.left;
      if (!dx) return;
      f3Lib.handlers.cardToMiddle({
        datum: { x: 0, y: 0 },
        svg: chart.svg,
        svg_dim: { width: 2 * (view.x + dx), height: 2 * view.y },
        scale: view.k,
        transition_time: 300,
      });
    }, 450); // después de que la librería termina de redibujar y mover la vista
    return () => clearTimeout(timer);
  }, [selectedId]);

  // Acercar y alejar alrededor del centro de la pantalla (para quien no puede pellizcar), y volver a ver todo.
  useEffect(() => {
    if (!controlsRef) return;
    controlsRef.current = {
      zoomBy: (factor) => {
        const chart = chartRef.current;
        const view = (chart?.svg?.parentNode as any)?.__zoom as { k: number; x: number; y: number } | undefined;
        if (!chart || !f3Lib || !view) return;
        const rect = chart.svg.getBoundingClientRect();
        const cx = rect.width / 2;
        const cy = rect.height / 2;
        const k = Math.min(2.5, Math.max(0.15, view.k * factor));
        const x = cx - ((cx - view.x) / view.k) * k;
        const y = cy - ((cy - view.y) / view.k) * k;
        f3Lib.handlers.cardToMiddle({
          datum: { x: 0, y: 0 },
          svg: chart.svg,
          svg_dim: { width: 2 * x, height: 2 * y },
          scale: k,
          transition_time: 250,
        });
      },
      fit: fitView,
      centerOnMain: () => {
        const chart = chartRef.current;
        const main = chart?.store?.getTree?.()?.data?.[0];
        if (!chart || !main) return;
        const phone = Boolean(containerRef.current && containerRef.current.clientWidth < PHONE_MAX_WIDTH);
        centerView(chart, containerRef.current, main, phone ? PHONE_MIN_SCALE : 1, 400, true);
        setNotice(null);
        onCenterVisibilityRef.current?.(true);
      },
    };
    return () => {
      controlsRef.current = null;
    };
  }, [controlsRef]);

  return (
    <>
      <div ref={containerRef} className="f3 relative h-full w-full overflow-hidden pt-20" />
      {/* Para el lector de pantalla: qué se abrió. */}
      <div className="sr-only" role="status" aria-live="polite">
        {announcement}
      </div>
      {/* Fuera del contenedor: la librería vacía el contenedor al redibujar. */}
      <div role="status" aria-live="polite">
        {notice && (
          <div className="absolute left-4 right-4 top-[140px] z-10 flex flex-col gap-3 rounded-2xl border-2 border-ink bg-adobe px-4 py-3 text-base text-ink sm:bottom-4 sm:left-auto sm:right-4 sm:top-auto sm:max-w-sm sm:flex-row sm:items-center">
            <span>
              {notice === "big"
                ? "Hay más familia a los lados. Arrastra para verla, o toca «Volver a mí»."
                : "Parte del árbol quedó fuera de la vista."}
            </span>
            <button
              type="button"
              onClick={() => {
                if (notice === "offscreen") fitView();
                else setNotice(null);
              }}
              className="min-h-12 shrink-0 rounded-full border-2 border-ink bg-white px-4 text-[1.125rem] font-bold text-ink hover:bg-adobe-2 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              {notice === "offscreen" ? "Ver todo" : "Entendido"}
            </button>
          </div>
        )}
      </div>
    </>
  );
}
