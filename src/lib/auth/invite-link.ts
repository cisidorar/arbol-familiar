// La dirección de los enlaces de invitación y de contraseña. Solo para el servidor.

import { headers } from "next/headers";

/** El dominio del sitio. APP_URL lo fija (en Vercel: https://<dominio>); sin ella se deduce del pedido. */
export async function siteBase(): Promise<string> {
  const base = process.env.APP_URL?.replace(/\/+$/, "");
  if (base) return base;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");
  return `${proto}://${host}`;
}

/** El enlace de un solo uso. Con `base` ya resuelta (por ejemplo, para usarlo después de responder, sin pedido a mano). */
export async function inviteLink(token: string, base?: string): Promise<string> {
  return `${base ?? (await siteBase())}/invitacion/${token}`;
}
