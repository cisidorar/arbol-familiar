import { NextResponse } from "next/server";
import { apiSession } from "@/lib/auth/session";
import { canAdmin, canEdit } from "@/lib/auth/roles";
import { sameOrigin } from "@/lib/auth/session";
import { sniffImage } from "@/lib/data/cemetery-photos";
import { saveUploadedPhoto } from "@/lib/data/ficha-photos";
import { deletePhoto, photoFichas } from "@/lib/data/ficha-photo-delete";
import { MAX_TASK_IMAGE_BYTES } from "@/lib/data/task-images";
import { parseUploadInput } from "@/lib/ficha-photo-input";
import { photoVisibleSql } from "@/lib/privacy";
import { getPool } from "@/lib/db/pool";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Foto de un acta vinculada a una ficha: /api/fichas/foto?id=<id de media>. La ve toda la familia con cuenta;
 * quien solo lee no ve las ligadas a alguien vivo (ver privacy.ts). Las de Tareas siguen siendo solo de administración.
 */
export async function GET(request: Request) {
  const { session, denied } = await apiSession();
  if (denied) return denied;
  const params = new URL(request.url).searchParams;
  const id = params.get("id");
  if (!id || !UUID.test(id)) return NextResponse.json({ error: "No se encontró." }, { status: 404 });
  // Antes de eliminar, quien administra ve en qué fichas está.
  if (params.has("fichas")) {
    if (!canAdmin(session.role)) return NextResponse.json({ error: "No tienes acceso." }, { status: 403 });
    const photo = await photoFichas(session.treeId, id);
    return photo ? NextResponse.json(photo) : NextResponse.json({ error: "No encontré esa foto." }, { status: 404 });
  }
  const { rows } = await getPool().query(
    `select f.content_type, f.data from media_files f join media m on m.id = f.media_id where f.media_id = $1 and m.tree_id = $2 and ${photoVisibleSql(canEdit(session.role))}`,
    [id, session.treeId],
  );
  if (!rows[0]) return NextResponse.json({ error: "No se encontró." }, { status: 404 });
  return new Response(new Uint8Array(rows[0].data), {
    headers: { "Content-Type": rows[0].content_type, "Cache-Control": "private, max-age=3600", "X-Content-Type-Options": "nosniff" },
  });
}

/** Sube una foto de acta desde una ficha (y, si se subió desde un hecho, la vincula a él). Solo administración. */
export async function POST(request: Request) {
  const { session, denied } = await apiSession("edit");
  if (denied) return denied;
  if (!canAdmin(session.role)) return NextResponse.json({ error: "No tienes acceso." }, { status: 403 });
  if (!sameOrigin(request)) return NextResponse.json({ error: "Pedido no permitido." }, { status: 403 });
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!form || !(file instanceof File)) return NextResponse.json({ error: "Falta la foto." }, { status: 400 });
  if (file.size > MAX_TASK_IMAGE_BYTES) return NextResponse.json({ error: "La foto es muy pesada (máximo 3 MB)." }, { status: 413 });
  const input = parseUploadInput(form, new Date().getFullYear());
  if (typeof input === "string") return NextResponse.json({ error: input }, { status: 400 });
  const data = Buffer.from(await file.arrayBuffer());
  const contentType = sniffImage(data);
  if (!contentType) return NextResponse.json({ error: "Eso no parece una foto (usa JPG, PNG o WebP)." }, { status: 400 });
  const result = await saveUploadedPhoto(session.treeId, { ...input, data, contentType });
  if (!result.ok) return NextResponse.json({ error: result.error, duplicate: result.duplicate ?? false }, { status: result.status });
  return NextResponse.json({ ok: true, title: result.title });
}

/** Elimina una foto de acta (?id=), o la quita solo de una ficha (?id=&person=). Solo administración. */
export async function DELETE(request: Request) {
  const { session, denied } = await apiSession("edit");
  if (denied) return denied;
  if (!canAdmin(session.role)) return NextResponse.json({ error: "No tienes acceso." }, { status: 403 });
  if (!sameOrigin(request)) return NextResponse.json({ error: "Pedido no permitido." }, { status: 403 });
  const params = new URL(request.url).searchParams;
  const id = params.get("id");
  const person = params.get("person");
  if (!id || !UUID.test(id) || (person !== null && !UUID.test(person))) return NextResponse.json({ error: "No se encontró." }, { status: 404 });
  const result = await deletePhoto(session.treeId, id, person, { id: session.user.id, name: session.user.name });
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json({ ok: true, deleted: result.deleted });
}
