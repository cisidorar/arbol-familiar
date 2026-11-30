// El título de una foto de acta que se pasa a una ficha. Se arma siempre igual para que photo-events.ts
// pueda ubicarla junto al hecho que documenta.

export const PHOTO_KINDS = [
  { key: "bautizo", label: "Bautizo", title: "Bautizo de" },
  { key: "nacimiento", label: "Nacimiento", title: "Inscripción de nacimiento de" },
  { key: "informacion", label: "Información matrimonial", title: "Información matrimonial de" },
  { key: "matrimonio", label: "Matrimonio", title: "Matrimonio de" },
  { key: "defuncion", label: "Defunción", title: "Defunción de" },
  { key: "sepultura", label: "Sepultura o cementerio", title: "Sepultura de" },
  { key: "otro", label: "Otro documento", title: "Documento de" },
] as const;

export type PhotoKind = (typeof PHOTO_KINDS)[number]["key"];

export const isPhotoKind = (v: unknown): v is PhotoKind => PHOTO_KINDS.some((k) => k.key === v);

export function photoTitle(kind: PhotoKind, names: readonly string[], year: number | null): string {
  const who = names.length > 1 ? `${names.slice(0, -1).join(", ")} y ${names[names.length - 1]}` : (names[0] ?? "");
  return `${PHOTO_KINDS.find((k) => k.key === kind)!.title} ${who}${year ? `, ${year}` : ""}`;
}
