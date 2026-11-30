// A qué hecho de la línea de vida corresponde cada foto de un acta. Las que se subieron desde un hecho tienen el
// vínculo guardado (event_ids) y ese manda. En las demás se deduce del título de la foto (qué clase de acta es y de qué año). Ante la duda no se asigna: es peor mostrar
// un acta como prueba de algo que no dice que dejarla en "Otras fotos".

type Entry = { kind: string; year: number | null; title: string; tag: string | null; person: { id: string } | null; edit?: { id: string | null } | null };
type Photo = { title: string | null; event_ids?: string[] | null };

/** Dónde puede ir una clase de acta, del lugar preferido al menos preferido. */
type Slot = (e: Entry) => boolean;

const plain = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const words = (e: Entry) => plain(`${e.tag ?? ""} ${e.title}`);
/** Un hecho anotado en palabras (no el tipo fijo), cuyo texto dice de qué se trata. */
const told = (re: RegExp): Slot => (e) => (e.kind === "EVEN" || e.kind === "RESEARCH") && re.test(words(e));
const kind = (...kinds: string[]): Slot => (e) => kinds.includes(e.kind);
/** Solo de la propia persona: la sepultura de un familiar no es la suya. */
const own = (...kinds: string[]): Slot => (e) => !e.person && kinds.includes(e.kind);

function slotsFor(title: string): Slot[] {
  const t = plain(title);
  if (/^inscripcion\b.*\bnacimiento/.test(t)) return [told(/inscripcion.*nacimiento/), own("BIRT")];
  if (/^bautizo\b/.test(t)) return [kind("BAPM", "CHR"), told(/^\s*(hecho\s+)?bautizo/), own("BIRT")];
  if (/^informacion matrimonial/.test(t)) return [told(/informacion matrimonial/), kind("MARR")];
  if (/^matrimonio\b/.test(t)) return [kind("MARR"), told(/matrimonio/)];
  if (/sepultura|cementerio/.test(t)) return [own("BURI"), own("DEAT")];
  if (/defuncion/.test(t)) return [own("DEAT"), own("BURI")];
  if (/^(partida|acta) de nacimiento|^nacimiento\b/.test(t)) return [own("BIRT")];
  return [];
}

/** El hecho (su posición en `entries`) al que va la foto, o -1 si no se sabe con seguridad. */
export function entryForPhoto(title: string | null, entries: readonly Entry[]): number {
  if (!title) return -1;
  const years = [...title.matchAll(/\b(1[5-9]\d\d|20\d\d)\b/g)].map((m) => Number(m[1]));
  for (const slot of slotsFor(title)) {
    const found = entries.flatMap((e, i) => (slot(e) ? [i] : []));
    if (!found.length) continue;
    if (years.length) {
      const same = found.find((i) => entries[i].year != null && years.includes(entries[i].year!));
      if (same !== undefined) return same;
      // Un hecho sin año es el único candidato posible; con otro año, es otro acontecimiento.
      if (found.length === 1 && entries[found[0]].year == null) return found[0];
    } else if (found.length === 1) return found[0];
  }
  return -1;
}

/** Reparte las fotos: las de cada hecho (por posición) y las que quedan sueltas. */
export function photosByEntry<T extends Photo>(photos: readonly T[], entries: readonly Entry[]): { byEntry: Map<number, T[]>; rest: T[] } {
  const byEntry = new Map<number, T[]>();
  const rest: T[] = [];
  for (const photo of photos) {
    const linked = photo.event_ids?.length ? entries.findIndex((e) => e.edit?.id != null && photo.event_ids!.includes(e.edit.id)) : -1;
    // Si el hecho vinculado no está en esta línea de vida (o se borró), queda la deducción por el título.
    const i = linked >= 0 ? linked : entryForPhoto(photo.title, entries);
    if (i < 0) rest.push(photo);
    else byEntry.set(i, [...(byEntry.get(i) ?? []), photo]);
  }
  return { byEntry, rest };
}
