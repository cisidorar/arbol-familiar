import { NextResponse } from "next/server";
import { apiSession } from "@/lib/auth/session";
import { canEdit } from "@/lib/auth/roles";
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
  const id = new URL(request.url).searchParams.get("id");
  if (!id || !UUID.test(id)) return NextResponse.json({ error: "No se encontró." }, { status: 404 });
  const { rows } = await getPool().query(
    `select f.content_type, f.data from media_files f join media m on m.id = f.media_id where f.media_id = $1 and m.tree_id = $2 and ${photoVisibleSql(canEdit(session.role))}`,
    [id, session.treeId],
  );
  if (!rows[0]) return NextResponse.json({ error: "No se encontró." }, { status: 404 });
  return new Response(new Uint8Array(rows[0].data), {
    headers: { "Content-Type": rows[0].content_type, "Cache-Control": "private, max-age=3600", "X-Content-Type-Options": "nosniff" },
  });
}
