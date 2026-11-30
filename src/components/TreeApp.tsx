"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { lineToViewer } from "@/lib/tree-nav";
import { closeness } from "@/lib/closeness";
import { canEdit } from "@/lib/auth/roles";
import AppHeader from "./AppHeader";
import type { CurrentUser } from "./UserMenu";
import AddRelative, { type AddTarget } from "./AddRelative";
import FamilyTree, { type TreeControls } from "./FamilyTree";
import PersonPanel from "./PersonPanel";
import { buttonClass } from "./ui";

// Botones de zoom: tinta sobre adobe, con el anillo de foco hacia adentro (el grupo recorta lo que sobresale).
const ZOOM_BUTTON =
  "grid h-12 w-12 place-items-center text-ink hover:bg-adobe-2 focus-visible:outline-3 focus-visible:-outline-offset-4 focus-visible:outline-ink";
const ZOOM_ICON = {
  viewBox: "0 0 24 24",
  className: "h-6 w-6",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2.5,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

export default function TreeApp({ data, user, homeId, selfId }: { data: any[]; user: CurrentUser; homeId?: string | null; selfId?: string | null }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // Si la persona del centro del árbol no está a la vista, "Volver a mí" pasa a ser el botón principal.
  const [centerHidden, setCenterHidden] = useState(false);
  // Sube cada vez que se edita una persona: le avisa al árbol que redibuje sus tarjetas.
  const [version, setVersion] = useState(0);

  // Al guardar una edición, la tarjeta de esa persona se actualiza en el
  // mismo objeto que ya tiene el árbol (sin recargar la página ni perder las
  // ramas abiertas).
  const personChanged = (id: string, card: Record<string, unknown>) => {
    const datum = data.find((d) => d.id === id);
    if (!datum) return;
    Object.assign(datum.data, card);
    setVersion((v) => v + 1);
  };

  // El "+" de una tarjeta: a quién se le está agregando un familiar.
  const [adding, setAdding] = useState<AddTarget | null>(null);
  // El control que abrió el menú del "+": el foco vuelve ahí al cerrarlo.
  const addTriggerRef = useRef<HTMLElement | null>(null);
  // En el teléfono la leyenda va plegada (un botón "?") para no tapar el árbol.
  const [legendOpen, setLegendOpen] = useState(false);
  // En escritorio también parte cerrada (tapaba tarjetas): queda el botón "Ayuda", y si alguien la deja abierta se recuerda.
  const [legendDesktop, setLegendDesktop] = useState(false);
  useEffect(() => {
    try {
      // Se lee tras montar (no en el servidor): por eso el estado se ajusta aquí.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (localStorage.getItem("arbol-ayuda") === "abierta") setLegendDesktop(true);
    } catch {
      /* sin almacenamiento: queda cerrada */
    }
  }, []);
  const toggleLegendDesktop = (open: boolean) => {
    setLegendDesktop(open);
    try {
      localStorage.setItem("arbol-ayuda", open ? "abierta" : "cerrada");
    } catch {
      /* sin almacenamiento: no se recuerda */
    }
  };
  const controls = useRef<TreeControls | null>(null);

  // Se agregó a alguien: llegan los datos del árbol al día. Se suman a los
  // mismos objetos que ya tiene el árbol (la persona nueva y los vínculos de
  // sus familiares), así no se recarga ni se pierden las ramas abiertas.
  const relativeAdded = (id: string, fresh: any[]) => {
    const known = new Map(data.map((d) => [d.id, d]));
    for (const datum of fresh) {
      const current = known.get(datum.id);
      if (current) current.rels = datum.rels;
      else data.push(datum);
    }
    setAdding(null);
    setVersion((v) => v + 1);
    setSelectedId(id);
  };

  // Llegaron datos del árbol al día sin cambiar de pantalla (se agregó a alguien desde un hecho de la ficha).
  const treeData = (fresh: any[]) => {
    const known = new Map(data.map((d) => [d.id, d]));
    for (const datum of fresh) {
      const current = known.get(datum.id);
      if (current) {
        current.rels = datum.rels;
        // También las marcas de la tarjeta (por ejemplo, el color de teoría de todos los antepasados), en el mismo objeto que usa el árbol.
        Object.assign(current.data, datum.data);
      } else data.push(datum);
    }
    setVersion((v) => v + 1);
  };

  // Se eliminó a alguien: se quita del mismo arreglo que usa el árbol y se
  // actualizan los vínculos de sus familiares. Si era el tronco, el árbol se
  // centra en un familiar suyo (o en quien quede).
  const personDeleted = (id: string, fresh: any[]) => {
    const gone = data.find((d) => d.id === id);
    const neighbours: string[] = gone ? [...(gone.rels.parents ?? []), ...(gone.rels.spouses ?? []), ...(gone.rels.children ?? [])] : [];
    const freshById = new Map(fresh.map((d) => [d.id, d]));
    for (let i = data.length - 1; i >= 0; i--) {
      const current = data[i];
      const next = freshById.get(current.id);
      if (!next) data.splice(i, 1);
      else current.rels = next.rels;
    }
    setSelectedId(null);
    setTrail((t) => t.filter((x) => x !== id));
    setMainId((m) => (m === id ? neighbours.find((n) => freshById.has(n)) ?? data[0]?.id ?? null : m));
    setVersion((v) => v + 1);
  };

  // Sube cada vez que se toca el título: el árbol vuelve a su vista de partida.
  const [resetKey, setResetKey] = useState(0);
  const [mainId, setMainId] = useState<string | null>(
    (homeId && data.some((d) => d.id === homeId) ? homeId : null) ?? data[0]?.id ?? null,
  );
  // Troncos anteriores, para poder deshacer un cambio de centro del árbol.
  const [trail, setTrail] = useState<string[]>([]);

  const recenter = (id: string) => {
    if (id === mainId) return;
    if (mainId) setTrail((t) => [...t, mainId].slice(-30));
    setMainId(id);
  };

  // Si el centro es un antepasado lejano de quien mira, se comprime el árbol a
  // la línea que baja hasta esa persona.
  const viewerId = [selfId, homeId].find((id) => id && data.some((d) => d.id === id)) ?? null;
  const line = useMemo(() => {
    if (!mainId || !viewerId) return null;
    return lineToViewer(new Map(data.map((d) => [d.id as string, d.rels])), mainId, viewerId);
    // `version` cambia cuando se agregan o quitan personas (los datos se mutan en el lugar).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, mainId, viewerId, version]);

  // «Mi familia»: solo línea directa y parientes cercanos de quien mira. Con 400 personas el árbol
  // completo abruma; «Todo el árbol» muestra a todos. Se arma una vez por cambio (las tarjetas
  // comparten `data` con el original, así que editar a alguien sigue funcionando).
  const [onlyMine, setOnlyMine] = useState(Boolean(viewerId));
  const [filterRev, setFilterRev] = useState(0);
  // Se abrieron los hijos y exparejas de quien mira (de partida van cerrados).
  const [openedOwn, setOpenedOwn] = useState(false);
  const filtered = useMemo(() => {
    if (!onlyMine || !viewerId) return null;
    const people = new Map<string, { id: string; rels: { parents: string[]; children: string[]; spouses: string[] } }>(
      data.map((d) => [d.id as string, { id: d.id as string, rels: { parents: d.rels.parents ?? [], children: d.rels.children ?? [], spouses: d.rels.spouses ?? [] } }]),
    );
    const keep = new Set<string>();
    for (const id of people.keys()) {
      const c = closeness(people, viewerId, id);
      if (c && c.level !== "otro") keep.add(id);
    }
    // De partida, quien mira no ve a sus hijos (ni a los descendientes de ellos) ni a sus exparejas: quedan
    // cerrados detrás de un botón en su propia tarjeta (ver `ownCollapsed`).
    let ownCollapsed: { id: string; label: string } | null = null;
    if (!openedOwn) {
      const me = data.find((d) => d.id === viewerId);
      const exes = ((me?.data as { divorced_from?: string[] } | undefined)?.divorced_from ?? []).filter((x) => keep.has(x));
      const kids = (me?.rels.children ?? []).filter((x: string) => keep.has(x));
      const below = new Set<string>();
      const queue = [...kids];
      for (let i = 0; i < queue.length; i++) {
        const id = queue[i];
        if (below.has(id)) continue;
        below.add(id);
        queue.push(...(people.get(id)?.rels.children ?? []));
      }
      const gone = new Set<string>([...exes, ...below]);
      for (const id of below) for (const sp of people.get(id)?.rels.spouses ?? []) if (sp !== viewerId) gone.add(sp);
      if (gone.size) {
        for (const id of gone) keep.delete(id);
        const parts = [
          kids.length ? `${kids.length} ${kids.length === 1 ? "hijo" : "hijos"}` : "",
          exes.length ? `${exes.length} ${exes.length === 1 ? "expareja" : "exparejas"}` : "",
        ].filter(Boolean);
        ownCollapsed = { id: viewerId, label: `Ver ${parts.join(" y ") || "más familia"}` };
      }
    }
    const only = (ids: string[] | undefined) => (ids ?? []).filter((x) => keep.has(x));
    const list = data
      .filter((d) => keep.has(d.id))
      .map((d) => ({ ...d, rels: { ...d.rels, parents: only(d.rels.parents), children: only(d.rels.children), spouses: only(d.rels.spouses) } }));
    // Cuántos familiares directos (padres, parejas, hijos) de cada persona quedaron fuera.
    const hidden = new Map<string, number>();
    for (const d of data) {
      if (!keep.has(d.id)) continue;
      const n = [...(d.rels.parents ?? []), ...(d.rels.spouses ?? []), ...(d.rels.children ?? [])].filter((x: string) => !keep.has(x)).length;
      if (n) hidden.set(d.id, n);
    }
    return { list, keep, hidden, ownCollapsed };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onlyMine, viewerId, filterRev, data, openedOwn]);
  // Si el centro cae fuera de «Mi familia» (se buscó a alguien lejano), se muestra todo el árbol.
  useEffect(() => {
    if (filtered && mainId && !filtered.keep.has(mainId)) setOnlyMine(false);
  }, [filtered, mainId]);
  // Se agregó o quitó a alguien: «Mi familia» se vuelve a armar.
  const lastCount = useRef(data.length);
  useEffect(() => {
    if (lastCount.current === data.length) return;
    lastCount.current = data.length;
    if (onlyMine) setFilterRev((r) => r + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.length]);

  // Tocar «Árbol» estando ya en el árbol: vuelve a como se veía al entrar, con quien eres al centro y sus padres.
  const startId = [selfId, homeId].find((id) => id && data.some((d) => d.id === id)) ?? data[0]?.id ?? null;
  const resetTree = () => {
    setSelectedId(null);
    setTrail([]);
    setMainId(startId);
    // La vista de partida es «Solo mi familia».
    setOnlyMine(Boolean(viewerId));
    setOpenedOwn(false);
    setFilterRev((r) => r + 1);
    setResetKey((k) => k + 1);
  };

  const previousId = trail[trail.length - 1] ?? null;
  const previous = previousId ? data.find((d) => d.id === previousId) : null;
  const goBack = () => {
    if (!previousId) return;
    setTrail((t) => t.slice(0, -1));
    setMainId(previousId);
  };

  return (
    // text-ink: sin esto los botones heredan el texto claro del modo oscuro del sistema y, sobre el adobe, no se ven.
    <div className="h-screen w-screen overflow-hidden album text-ink">
      {/* Para quien recorre con teclado: lo primero que aparece al pulsar Tab; salta la cabecera y las decenas de tarjetas. */}
      <a
        href="#despues-del-arbol"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-40 focus:rounded-full focus:border-2 focus:border-ink focus:bg-white focus:px-5 focus:py-3 focus:text-[1.125rem] focus:font-bold focus:text-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        Saltar al árbol
      </a>
      <AppHeader
        current="arbol"
        user={user}
        count={data.length}
        floating
        onResetTree={resetTree}
        onSelectPerson={(id) => {
          // Buscar a alguien es partir de nuevo: no deja un "Volver a…" atrás.
          setSelectedId(id);
          setTrail([]);
          setMainId(id);
        }}
      />

      <main aria-label="Árbol genealógico" className="h-full w-full pb-[calc(8.5rem+env(safe-area-inset-bottom))] sm:pb-0">
        <FamilyTree
          key={filtered ? `mine-${filterRev}` : "all"}
          data={filtered ? filtered.list : data}
          hiddenRelatives={filtered?.hidden ?? null}
          ownCollapsed={filtered?.ownCollapsed ?? null}
          onOpenOwn={() => {
            setOpenedOwn(true);
            setFilterRev((r) => r + 1);
          }}
          onShowAll={(id) => {
            setOnlyMine(false);
            if (id) recenter(id);
          }}
          mainId={mainId}
          line={line}
          version={version}
          resetKey={resetKey}
          controlsRef={controls}
          onSelectPerson={(id) => setSelectedId(id)}
          selectedId={selectedId}
          onCenterVisibility={(visible) => setCenterHidden(!visible)}
          onRecenter={recenter}
          onAddRelative={
            canEdit(user.role)
              ? (id, rect) => {
                  addTriggerRef.current = document.activeElement as HTMLElement | null;
                  setAdding({ personId: id, rect: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom } });
                }
              : undefined
          }
        />
      </main>
      <div id="despues-del-arbol" tabIndex={-1} />

      {previous && (
        <button
          onClick={goBack}
          className="absolute left-4 top-[132px] z-10 flex min-h-12 sm:top-[104px] max-w-[calc(100%-2rem)] items-center gap-2 rounded-full border-2 border-ink bg-adobe px-5 text-[1.125rem] font-bold text-ink hover:bg-adobe-2"
        >
          <span aria-hidden="true">←</span>
          <span className="truncate">Volver a {previous.data.label}</span>
        </button>
      )}

      {/* Controles del árbol en la pantalla grande: arriba a la derecha. En el teléfono van en la barra de abajo. */}
      <div className="absolute right-4 top-[104px] z-10 hidden flex-col items-end gap-3 sm:flex">
        {/* Acercar, alejar y ver todo: para quien no puede pellizcar la pantalla. */}
        <div className="flex flex-col overflow-hidden rounded-2xl border-2 border-ink bg-adobe" role="group" aria-label="Zoom del árbol">
          <button type="button" onClick={() => controls.current?.zoomBy(1.3)} aria-label="Acercar el árbol" className={ZOOM_BUTTON}>
            <svg {...ZOOM_ICON}>
              <path d="M12 5v14M5 12h14" />
            </svg>
          </button>
          <button type="button" onClick={() => controls.current?.zoomBy(1 / 1.3)} aria-label="Alejar el árbol" className={`${ZOOM_BUTTON} border-t-2 border-ink`}>
            <svg {...ZOOM_ICON}>
              <path d="M5 12h14" />
            </svg>
          </button>
          <button type="button" onClick={() => controls.current?.fit()} aria-label="Ver todo el árbol" className={`${ZOOM_BUTTON} border-t-2 border-ink`}>
            <svg {...ZOOM_ICON}>
              <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
            </svg>
          </button>
        </div>

        {viewerId && (
          <button
            type="button"
            onClick={() => setOnlyMine((v) => !v)}
            aria-pressed={onlyMine}
            className={buttonClass("secundario")}
          >
            {onlyMine ? "Ver todo el árbol" : "Solo mi familia"}
          </button>
        )}
        {/* Volver a la persona de quien mira: si el árbol está centrado en otro, lo recentra; si no, la trae a la vista. */}
        {viewerId && (
          <button
            type="button"
            onClick={() => (viewerId === mainId ? controls.current?.centerOnMain() : recenter(viewerId))}
            className={buttonClass(centerHidden ? "principal" : "secundario")}
          >
            Volver a mí
          </button>
        )}
      </div>

      {/* Teléfono: una barra propia sobre la de secciones (ayuda, volver a mí, zoom), para no tapar el árbol. */}
      <div className="fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-10 flex items-center gap-2 border-t-2 border-ink bg-adobe px-4 py-2 sm:hidden">
        <button
          type="button"
          onClick={() => setLegendOpen((o) => !o)}
          aria-expanded={legendOpen}
          aria-label={legendOpen ? "Ocultar la ayuda" : "Mostrar la ayuda del árbol"}
          className="flex min-h-12 items-center gap-2 whitespace-nowrap rounded-full border-2 border-ink bg-adobe px-3 text-[1.125rem] font-bold text-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          {legendOpen ? "× Cerrar" : "? Ayuda"}
        </button>
        {viewerId && (
          <button type="button" onClick={() => setOnlyMine((v) => !v)} aria-pressed={onlyMine} className={buttonClass("secundario", "whitespace-nowrap px-3")}>
            {onlyMine ? "Todo" : "Mi familia"}
          </button>
        )}
        {viewerId && (
          <button
            type="button"
            onClick={() => (viewerId === mainId ? controls.current?.centerOnMain() : recenter(viewerId))}
            className={buttonClass(centerHidden ? "principal" : "secundario", "whitespace-nowrap px-3")}
          >
            Volver a mí
          </button>
        )}
        <div className="ml-auto flex overflow-hidden rounded-2xl border-2 border-ink" role="group" aria-label="Zoom del árbol">
          <button type="button" onClick={() => controls.current?.zoomBy(1 / 1.3)} aria-label="Alejar el árbol" className={ZOOM_BUTTON}>
            <svg {...ZOOM_ICON}>
              <path d="M5 12h14" />
            </svg>
          </button>
          <button type="button" onClick={() => controls.current?.zoomBy(1.3)} aria-label="Acercar el árbol" className={`${ZOOM_BUTTON} border-l-2 border-ink`}>
            <svg {...ZOOM_ICON}>
              <path d="M12 5v14M5 12h14" />
            </svg>
          </button>
        </div>
      </div>
      <div
        className={`pointer-events-none absolute bottom-[calc(9.5rem+env(safe-area-inset-bottom))] left-4 z-10 max-w-[calc(100%-2rem)] flex-col gap-2 rounded-2xl border-2 border-ink bg-adobe px-4 py-3 text-base text-ink sm:bottom-4 sm:max-w-md ${legendDesktop ? "sm:flex" : "sm:hidden"} ${legendOpen ? "flex" : "hidden"}`}
      >
        <div className="flex items-center justify-between gap-4">
          <span className="font-slab text-[1.125rem] font-bold">Cómo leer el árbol</span>
          <button
            type="button"
            onClick={() => toggleLegendDesktop(false)}
            className="pointer-events-auto hidden min-h-9 items-center rounded-full border-2 border-ink bg-white px-3 text-base font-bold hover:bg-adobe-2 sm:inline-flex"
          >
            × Ocultar
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="flex items-center gap-1.5">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="#3f7fcb" aria-hidden="true">
              <circle cx="12" cy="8" r="4" />
              <path d="M4 21c0-4.4 3.6-6.6 8-6.6s8 2.2 8 6.6z" />
            </svg>
            Hombre
          </span>
          <span className="flex items-center gap-1.5">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="#c44f72" aria-hidden="true">
              <circle cx="12" cy="8" r="4" />
              <path d="M7.4 8h9.2v7.4c0 .6-.4 1-1 1H8.4c-.6 0-1-.4-1-1z" />
              <path d="M4 21c0-4.4 3.6-6.6 8-6.6s8 2.2 8 6.6z" />
            </svg>
            Mujer
          </span>
        </div>
        <div>Toca una tarjeta para abrir su ficha. «Centro» marca de quién parte el árbol.</div>
        <div>Los botones («Padres», «Hijos», «Otra pareja») abren esa rama.</div>
        <div>«1 foto» o «2 fotos»: hay actas para ver en su ficha.</div>
        <div>«Ver 4 familiares más»: tiene parientes que ahora no se muestran.</div>
        {user.role === "admin" && (
          <div className="flex items-center gap-2">
            <span aria-hidden="true" className="inline-block h-5 w-7 shrink-0 rounded-md border-[3px] border-teja bg-white" />
            Borde naranja: hay algo por revisar (solo lo ve administración).
          </div>
        )}
        <div className="flex items-center gap-2">
          <svg viewBox="0 0 40 6" className="h-1.5 w-10 shrink-0" aria-hidden="true">
            <line x1="1" y1="3" x2="39" y2="3" stroke="#a39986" strokeWidth="2.5" strokeDasharray="3 7" />
          </svg>
          Línea punteada: la pareja ya se divorció.
        </div>
        <div className="flex items-center gap-2">
          <svg viewBox="0 0 40 6" className="h-1.5 w-10 shrink-0" aria-hidden="true">
            <line x1="1" y1="3" x2="39" y2="3" stroke="#6b4aa0" strokeWidth="3" strokeDasharray="9 6" />
          </svg>
          Violeta: teoría, todavía sin acta.
        </div>
      </div>
      {!legendDesktop && (
        <button
          type="button"
          onClick={() => toggleLegendDesktop(true)}
          className="absolute bottom-4 left-4 z-10 hidden min-h-12 items-center rounded-full border-2 border-ink bg-adobe px-4 text-[1.125rem] font-bold text-ink hover:bg-adobe-2 sm:inline-flex"
        >
          ? Ayuda
        </button>
      )}

      {adding && (
        <AddRelative
          key={adding.personId}
          target={adding}
          data={data}
          onClose={() => {
            setAdding(null);
            const trigger = addTriggerRef.current;
            setTimeout(() => trigger?.isConnected && trigger.focus?.({ preventScroll: true }), 0);
          }}
          onAdded={relativeAdded}
        />
      )}

      <PersonPanel
        personId={selectedId}
        mainId={mainId}
        homeId={selfId ?? null}
        data={data}
        onClose={() => {
          const id = selectedId;
          setSelectedId(null);
          // La librería redibuja las tarjetas: se busca la de esta persona (data-id) y se le devuelve el foco.
          setTimeout(() => {
            const card = id ? document.querySelector<HTMLElement>(`.f3 .card[data-id="${id}"]`) : null;
            card?.focus({ preventScroll: true });
          }, 120);
        }}
        onPersonChanged={personChanged}
        onPersonDeleted={personDeleted}
        onTreeData={treeData}
        onNavigate={(id) => {
          setSelectedId(id);
          recenter(id);
        }}
      />
    </div>
  );
}
