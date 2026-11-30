import { NextResponse } from "next/server";
import { canAdmin } from "@/lib/auth/roles";
import { apiSession, sameOrigin } from "@/lib/auth/session";
import { promoteTaskImage } from "@/lib/data/ficha-photos";
import { parsePromoteInput } from "@/lib/ficha-photo-input";

/** Pasa a una o más fichas una foto subida a una tarea. Como Tareas, es solo para administración. */
export async function POST(request: Request) {
  const { session, denied } = await apiSession("edit");
  if (denied) return denied;
  if (!canAdmin(session.role)) return NextResponse.json({ error: "No tienes acceso." }, { status: 403 });
  if (!sameOrigin(request)) return NextResponse.json({ error: "Pedido no permitido." }, { status: 403 });
  const input = parsePromoteInput(await request.json().catch(() => null), new Date().getFullYear());
  if (typeof input === "string") return NextResponse.json({ error: input }, { status: 400 });
  const result = await promoteTaskImage(session.treeId, input);
  if (!result.ok) return NextResponse.json({ error: result.error, duplicate: result.duplicate ?? false }, { status: result.status });
  return NextResponse.json({ ok: true, title: result.title });
}
