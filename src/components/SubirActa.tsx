"use client";

import { useEffect, useState } from "react";
import { buttonClass } from "./ui";
import { shrinkImage } from "@/lib/shrink-image";
import { PHOTO_KINDS, isPhotoKind, type PhotoKind } from "@/lib/photo-title";

const field = "mt-1 min-h-12 w-full rounded-lg border-2 border-[#8f8a80] bg-white px-3.5 py-2 text-[1.125rem] font-normal text-ink focus:border-ink";

type Props = {
  person: { id: string; name: string };
  /** El hecho desde el que se sube; sin él, la foto se ubica por su título. */
  eventId?: string;
  kind?: PhotoKind;
  year?: number | null;
  source?: string | null;
  partner?: { id: string; name: string } | null;
  label: string;
  onSaved: () => Promise<void>;
};

/** Botón y formulario para subir la foto de un acta desde la ficha, con lo que ya se sabe del hecho puesto. */
export default function SubirActa({ person, eventId, kind: initialKind, year: initialYear, source: initialSource, partner, label, onSaved }: Props) {
  const [open, setOpen] = useState(false);
  const [photo, setPhoto] = useState<{ blob: Blob; url: string } | null>(null);
  const [kind, setKind] = useState<PhotoKind | "">("");
  const [year, setYear] = useState("");
  const [source, setSource] = useState("");
  const [text, setText] = useState("");
  const [alsoPartner, setAlsoPartner] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [duplicate, setDuplicate] = useState(false);
  const [done, setDone] = useState(false);

  // La vista previa ocupa memoria del navegador hasta que se libera.
  useEffect(() => () => void (photo && URL.revokeObjectURL(photo.url)), [photo]);

  function start() {
    setPhoto(null);
    setKind(initialKind ?? "");
    setYear(initialYear ? String(initialYear) : "");
    setSource(initialSource ?? "");
    setText("");
    setAlsoPartner(true);
    setError(null);
    setDuplicate(false);
    setDone(false);
    setOpen(true);
  }

  async function pick(file: File | undefined) {
    setError(null);
    setDuplicate(false);
    if (!file) return setPhoto(null);
    try {
      const blob = await shrinkImage(file);
      setPhoto({ blob, url: URL.createObjectURL(blob) });
    } catch {
      setPhoto(null);
      setError("No pude leer ese archivo. Prueba con una foto o captura en JPG o PNG.");
    }
  }

  async function save(allowDuplicate: boolean) {
    if (!photo) return;
    setBusy(true);
    setError(null);
    try {
      const body = new FormData();
      body.set("file", photo.blob, "foto.jpg");
      body.append("person", person.id);
      if (partner && alsoPartner) body.append("person", partner.id);
      if (eventId) body.set("event", eventId);
      body.set("kind", kind);
      body.set("year", year);
      body.set("source", source);
      body.set("transcription", text);
      if (allowDuplicate) body.set("allowDuplicate", "1");
      const res = await fetch("/api/fichas/foto", { method: "POST", body });
      const j = await res.json().catch(() => null);
      if (!res.ok) {
        setDuplicate(Boolean(j?.duplicate));
        throw new Error(j?.error ?? "No se pudo subir la foto. Inténtalo otra vez.");
      }
      setDone(true);
      setOpen(false);
      await onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo subir la foto.");
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <div className="relative z-10 mt-3">
        <button type="button" onClick={start} className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-dashed border-ink/50 bg-white px-4 py-1 text-base font-bold text-ink hover:border-ink">
          <span aria-hidden="true">+</span> {label}
        </button>
        {done && (
          <p role="status" className="mt-1 text-base font-bold text-parra">
            ✓ La foto quedó guardada
          </p>
        )}
      </div>
    );
  }

  return (
    <form
      aria-label={label}
      className="relative z-10 mt-3 space-y-3 rounded-2xl border-2 border-ink bg-white p-4"
      onSubmit={(e) => {
        e.preventDefault();
        void save(false);
      }}
    >
      <label className="block text-base font-bold">
        Foto del acta
        <input type="file" accept="image/*" autoFocus className="mt-1 block w-full text-base font-normal file:mr-3 file:min-h-11 file:rounded-full file:border-2 file:border-ink file:bg-white file:px-4 file:font-bold" onChange={(e) => void pick(e.target.files?.[0])} />
      </label>
      {photo && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photo.url} alt="La foto que vas a subir" className="max-h-64 w-full rounded-lg border-2 border-line bg-adobe-2 object-contain" />
      )}
      <div className="grid gap-3 sm:grid-cols-[1fr_7rem]">
        <label className="block text-base font-bold">
          Tipo de acta
          <select className={field} value={kind} onChange={(e) => { setKind(isPhotoKind(e.target.value) ? e.target.value : ""); setDuplicate(false); }}>
            <option value="">Elige…</option>
            {PHOTO_KINDS.map((k) => (
              <option key={k.key} value={k.key}>
                {k.label}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-base font-bold">
          Año
          <input className={field} inputMode="numeric" maxLength={4} value={year} onChange={(e) => setYear(e.target.value.replace(/\D/g, ""))} />
        </label>
      </div>
      <label className="block text-base font-bold">
        De dónde salió <span className="font-normal text-gris">(enlace, opcional)</span>
        <input className={field} type="url" value={source} placeholder="https://…" onChange={(e) => setSource(e.target.value)} />
      </label>
      {initialSource && source === initialSource && <p className="text-base text-gris">Es el enlace de la fuente de este hecho. Cámbialo si la foto salió de otro lado.</p>}
      <label className="block text-base font-bold">
        Transcripción y resumen <span className="font-normal text-gris">(opcional)</span>
        <textarea className={`${field} min-h-24`} value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      {partner && (
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-base">
          <input type="checkbox" className="h-6 w-6 shrink-0 accent-burdeos" checked={alsoPartner} onChange={(e) => { setAlsoPartner(e.target.checked); setDuplicate(false); }} />
          También en la ficha de {partner.name}
        </label>
      )}
      <p className="text-base text-gris">La verá la familia con cuenta.</p>
      {error && (
        <p role="alert" className="text-base font-bold text-burdeos">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        {duplicate ? (
          <button type="button" disabled={busy} onClick={() => void save(true)} className={buttonClass("principal")}>
            {busy ? "Subiendo…" : "Guardar igual"}
          </button>
        ) : (
          <button type="submit" disabled={busy || !photo || !kind} className={buttonClass("principal", "disabled:opacity-50")}>
            {busy ? "Subiendo…" : "Guardar la foto"}
          </button>
        )}
        <button type="button" onClick={() => setOpen(false)} className={buttonClass("secundario")}>
          Cancelar
        </button>
      </div>
    </form>
  );
}
