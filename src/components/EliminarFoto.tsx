"use client";

import { useState } from "react";
import type { PhotoFichas } from "@/lib/data/ficha-photo-delete";
import { usosDeFoto } from "@/lib/historias";

export type Borrado = {
  /** La ficha abierta: si la foto está en varias, se puede quitar solo de esta. */
  persona: { id: string; name: string };
  onDeleted: () => Promise<void>;
};

const boton = "min-h-12 rounded-full border-2 px-5 text-base font-bold disabled:opacity-50";

/** Eliminar la foto abierta, en dos pasos: primero se dice en qué fichas está y recién ahí se confirma. */
export default function EliminarFoto({ fotoId, borrado, onDone }: { fotoId: string; borrado: Borrado; onDone: () => void }) {
  const [info, setInfo] = useState<PhotoFichas | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function pedir(url: string, method: "GET" | "DELETE") {
    const res = await fetch(url, { method });
    const body = await res.json().catch(() => null);
    if (!res.ok) throw new Error(body?.error ?? "No se pudo. Inténtalo otra vez.");
    return body;
  }

  async function preguntar() {
    setBusy(true);
    setError(null);
    try {
      setInfo(await pedir(`/api/fichas/foto?id=${fotoId}&fichas=1`, "GET"));
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo. Inténtalo otra vez.");
    } finally {
      setBusy(false);
    }
  }

  async function eliminar(soloDe: string | null) {
    setBusy(true);
    setError(null);
    try {
      await pedir(`/api/fichas/foto?id=${fotoId}${soloDe ? `&person=${soloDe}` : ""}`, "DELETE");
      onDone();
      await borrado.onDeleted();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo eliminar. Inténtalo otra vez.");
      setBusy(false);
    }
  }

  const nombres = info?.people.map((p) => p.name) ?? [];
  const lista = nombres.length > 1 ? `${nombres.slice(0, -1).join(", ")} y ${nombres.at(-1)}` : nombres[0];
  const usos = usosDeFoto(fotoId);
  const estaAqui = Boolean(info?.people.some((p) => p.id === borrado.persona.id));

  return (
    <div className="shrink-0 border-t border-white/25 px-4 py-2 text-white" onClick={(e) => e.stopPropagation()}>
      {!info ? (
        <button type="button" onClick={() => void preguntar()} disabled={busy} className="min-h-11 text-base font-bold underline decoration-2 underline-offset-4 disabled:opacity-50">
          {busy ? "Revisando…" : "Eliminar esta foto"}
        </button>
      ) : (
        <div role="alertdialog" aria-label="Confirmar que se elimina la foto" className="space-y-2 py-1">
          <p className="text-[1.125rem] font-bold">
            {nombres.length ? `Esta foto está en ${nombres.length > 1 ? "las fichas" : "la ficha"} de ${lista}.` : "Esta foto no está en ninguna ficha."} Si la eliminas, no se puede recuperar.
          </p>
          {/* Una historia apunta a esta imagen exacta: sin ella, ese capítulo se queda sin acta. */}
          {usos.length > 0 && (
            <p className="rounded-xl border-2 border-trigo px-3 py-2 text-[1.125rem]">
              <strong>Ojo:</strong> se usa en {usos.join(" y ")}. Si la eliminas, ese capítulo queda sin imagen, aunque subas otra: hay que cambiarla en la historia.
            </p>
          )}
          <div className="flex flex-wrap gap-3">
            {estaAqui && nombres.length > 1 && (
              <button type="button" disabled={busy} onClick={() => void eliminar(borrado.persona.id)} className={`${boton} border-white bg-white text-ink`}>
                Quitar solo de la ficha de {borrado.persona.name}
              </button>
            )}
            <button type="button" disabled={busy} onClick={() => void eliminar(null)} className={`${boton} border-white bg-teja text-white`}>
              {busy ? "Eliminando…" : nombres.length > 1 ? "Eliminar de todas" : "Sí, eliminar la foto"}
            </button>
            <button type="button" autoFocus disabled={busy} onClick={() => setInfo(null)} className={`${boton} border-white text-white`}>
              Cancelar
            </button>
          </div>
        </div>
      )}
      {error && (
        <p role="alert" className="mt-1 text-base font-bold text-trigo">
          {error}
        </p>
      )}
    </div>
  );
}
