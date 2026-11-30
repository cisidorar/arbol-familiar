"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import PersonPicker, { type PersonRef } from "./PersonPicker";
import { buttonClass } from "./ui";
import { MAX_PEOPLE } from "@/lib/ficha-photo-input";
import { PHOTO_KINDS, isPhotoKind, photoTitle, type PhotoKind } from "@/lib/photo-title";

const field = "min-h-12 w-full rounded-lg border-2 border-[#8f8a80] bg-white px-3.5 py-2 text-[1.125rem] text-ink focus:border-ink";

/** Formulario para pasar a la ficha una foto de la tarea. Antes de guardar se ven la foto y a quiénes va. */
export default function PasarAFicha({ imageId, src, link, onClose }: { imageId: string; src: string; link: string | null; onClose: () => void }) {
  const router = useRouter();
  const [people, setPeople] = useState<PersonRef[]>([]);
  const [kind, setKind] = useState<PhotoKind | "">("");
  const [year, setYear] = useState("");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [duplicate, setDuplicate] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);

  const preview = kind && people.length ? photoTitle(kind, people.map((p) => p.name), /^\d{4}$/.test(year) ? Number(year) : null) : null;

  async function save(allowDuplicate: boolean) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/tareas/imagen/ficha", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageId, personIds: people.map((p) => p.id), kind, year, transcription: text, allowDuplicate }),
      });
      const j = await res.json().catch(() => null);
      if (!res.ok) {
        setDuplicate(Boolean(j?.duplicate));
        throw new Error(j?.error ?? "No se pudo pasar la foto. Inténtalo otra vez.");
      }
      setSaved(j.title);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo pasar la foto.");
    } finally {
      setBusy(false);
    }
  }

  // Cambiar a quién va o qué es borra el aviso: hay que volver a comprobarlo.
  const clear = () => {
    setError(null);
    setDuplicate(false);
  };

  if (saved) {
    return (
      <div role="status" className="mt-3 rounded-2xl border-2 border-parra bg-white p-4">
        <p className="text-[1.125rem] font-bold">✓ Quedó en la ficha</p>
        <p className="mt-1 text-base">{saved}</p>
        <p className="mt-2 flex flex-wrap gap-2">
          {people.map((p) => (
            <a key={p.id} href={`/persona/${p.id}`} className={buttonClass("secundario", "!min-h-11 !px-4 !py-1")}>
              Ver la ficha de {p.name.split(" ")[0]}
            </a>
          ))}
          <button type="button" onClick={onClose} className={buttonClass("enlace", "!min-h-11")}>
            Cerrar
          </button>
        </p>
      </div>
    );
  }

  return (
    <form
      aria-label="Pasar la foto a la ficha"
      className="mt-3 space-y-4 rounded-2xl border-2 border-ink bg-white p-4"
      onSubmit={(e) => {
        e.preventDefault();
        void save(false);
      }}
    >
      <p className="font-slab text-[1.25rem] font-bold">Pasar a la ficha</p>
      <a href={src} target="_blank" rel="noopener noreferrer" className="block">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="La foto que vas a pasar" className="max-h-72 w-full rounded-lg border-2 border-line bg-adobe-2 object-contain" />
        <span className="mt-1 block text-base font-bold underline decoration-2 underline-offset-4">Ver la foto grande</span>
      </a>

      <div>
        <p className="mb-1 text-[1.125rem] font-bold">¿De quién es?</p>
        {people.length > 0 && (
          <ul className="mb-2 space-y-2">
            {people.map((p) => (
              <li key={p.id}>
                <PersonPicker
                  value={p}
                  onChange={() => {
                    setPeople((l) => l.filter((x) => x.id !== p.id));
                    clear();
                  }}
                />
              </li>
            ))}
          </ul>
        )}
        {people.length < MAX_PEOPLE && (
          <PersonPicker
            key={people.length}
            value={null}
            placeholder={people.length ? "Agregar otra persona (por ejemplo, en un matrimonio)" : "Buscar por nombre"}
            onChange={(p) => {
              if (p && !people.some((x) => x.id === p.id)) setPeople((l) => [...l, p]);
              clear();
            }}
          />
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-[1fr_9rem]">
        <label className="block text-[1.125rem] font-bold">
          Tipo de acta
          <select
            className={`${field} mt-1 font-normal`}
            value={kind}
            onChange={(e) => {
              setKind(isPhotoKind(e.target.value) ? e.target.value : "");
              clear();
            }}
          >
            <option value="">Elige…</option>
            {PHOTO_KINDS.map((k) => (
              <option key={k.key} value={k.key}>
                {k.label}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-[1.125rem] font-bold">
          Año
          <input className={`${field} mt-1 font-normal`} inputMode="numeric" maxLength={4} value={year} onChange={(e) => { setYear(e.target.value.replace(/\D/g, "")); clear(); }} />
        </label>
      </div>

      <label className="block text-[1.125rem] font-bold">
        Transcripción y resumen <span className="font-normal text-gris">(opcional)</span>
        <textarea className={`${field} mt-1 min-h-28 font-normal`} value={text} onChange={(e) => setText(e.target.value)} />
      </label>

      <p className="text-base">
        <span className="font-bold">Origen: </span>
        {link ? (
          <a href={link} target="_blank" rel="noopener noreferrer" className="break-all underline underline-offset-4">
            {link}
          </a>
        ) : (
          <span className="text-gris">esta foto no se subió en el espacio de un enlace, así que quedará sin origen.</span>
        )}
      </p>

      {preview && (
        <p className="rounded-xl bg-adobe-2 px-3.5 py-2.5 text-base">
          <span className="font-bold">Quedará como: </span>
          {preview}. La verá la familia con cuenta; si el acta nombra a alguien vivo que elegiste, quien solo lee no la verá.
        </p>
      )}

      {error && (
        <p role="alert" className="text-base font-bold text-burdeos">
          {error}
        </p>
      )}

      <div className="flex flex-wrap gap-3">
        {duplicate ? (
          <button type="button" disabled={busy} onClick={() => void save(true)} className={buttonClass("principal")}>
            {busy ? "Guardando…" : "Guardar igual"}
          </button>
        ) : (
          <button type="submit" disabled={busy || !preview} className={buttonClass("principal", "disabled:opacity-50")}>
            {busy ? "Guardando…" : "Pasar a la ficha"}
          </button>
        )}
        <button type="button" onClick={onClose} className={buttonClass("secundario")}>
          Cancelar
        </button>
      </div>
    </form>
  );
}
