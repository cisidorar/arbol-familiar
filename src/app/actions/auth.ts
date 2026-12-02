"use server";

// Entrar, salir y usar un enlace de invitación. Son acciones de servidor: las
// llaman los formularios de /login y /invitacion/[token].

import { redirect } from "next/navigation";
import { after } from "next/server";
import { passwordProblem } from "@/lib/auth/password";
import { normalizeEmail } from "@/lib/auth/roles";
import { inviteLink, siteBase } from "@/lib/auth/invite-link";
import { createSession, destroySession, getSession } from "@/lib/auth/session";
import { getDefaultTreeId } from "@/lib/data/tree";
import { mailConfigured, resetEmail, sendMail } from "@/lib/mail";
import { clientIp, countRecent, ipIsLimited, logSecurity } from "@/lib/data/security-log";
import { acceptInvitation, attemptLogin, createPasswordReset, findMemberByEmail, getInvitation, markInvitationSent, RESET_VALID_HOURS } from "@/lib/data/users";

// Tras un error el formulario se vacía: se devuelve lo escrito (nunca la
// contraseña) para volver a ponerlo y no obligar a tipearlo de nuevo.
export type FormState = { error: string; email?: string; name?: string } | undefined;

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  const typed = String(formData.get("email") ?? "").trim().slice(0, 254);
  const email = normalizeEmail(typed);
  const password = String(formData.get("password") ?? "");
  // Siempre el mismo mensaje (correo desconocido, contraseña mala o cuenta bloqueada): no se revela
  // qué correos existen. El aviso de esperar sirve para quien de verdad se bloqueó.
  const wrong = {
    error: "El correo o la contraseña no coinciden. Revísalos e intenta de nuevo. Si fallaste varias veces seguidas, espera 15 minutos.",
    email: typed,
  };
  if (!email || !password) return wrong;

  // Una misma conexión con demasiados intentos fallidos se frena antes de calcular nada.
  const ip = await clientIp();
  if (await ipIsLimited(ip)) {
    await logSecurity("conexion_limitada", { email, ip });
    return { error: "Hubo demasiados intentos desde esta conexión. Espera 15 minutos y vuelve a probar.", email: typed };
  }

  const result = await attemptLogin(email, password);
  if (!result.ok) {
    await logSecurity(result.reason === "locked" ? "entrada_bloqueada" : "entrada_fallida", { userId: result.userId, email, ip });
    return wrong;
  }
  await logSecurity("entrada", { userId: result.userId, email, ip });
  // Casilla "Mantener la sesión abierta": sin ella la sesión dura un día y se cierra con el navegador.
  await createSession(result.userId, formData.get("remember") === "on");
  redirect("/inicio");
}

export async function logout(): Promise<void> {
  const session = await getSession();
  if (session) await logSecurity("salida", { userId: session.user.id, email: session.user.email });
  await destroySession();
  redirect("/");
}

export async function acceptInvite(_prev: FormState, formData: FormData): Promise<FormState> {
  const token = String(formData.get("token") ?? "");
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  const invitation = await getInvitation(token);
  if (!invitation) return { error: "Este enlace ya no sirve: venció o ya se usó. Si ya creaste tu cuenta, entra con tu correo y tu contraseña; si no, pídele un enlace nuevo a quien administra el archivo." };

  // Con la persona del árbol elegida por quien invita, el nombre sale de ella; si no (invitaciones antiguas), se pide.
  const name =
    invitation.kind === "reset" ? invitation.userName ?? "" : invitation.personName ?? String(formData.get("name") ?? "").trim();
  if (invitation.kind === "invite" && (name.length < 2 || name.length > 200)) {
    return { error: "Escribe tu nombre, por favor." };
  }
  const problem = passwordProblem(password);
  if (problem) return { error: problem, name };
  if (password !== confirm) return { error: "Las dos contraseñas no son iguales. Escríbelas de nuevo.", name };

  const result = await acceptInvitation(token, name, password);
  if (!result.ok) return { error: result.error, name };
  await logSecurity(result.kind === "reset" ? "contrasena_cambiada" : "invitacion_aceptada", { userId: result.userId, email: result.email });
  await createSession(result.userId);
  redirect("/inicio");
}

// ---- Olvidé mi contraseña ----------------------------------------------------------------------------------------
//
// Quien la olvidó pide un enlace con su correo. La respuesta es SIEMPRE la misma, exista o no la cuenta: así nadie puede
// averiguar qué correos están en el archivo. El correo se arma y se manda después de responder (`after`), para que la
// respuesta tampoco tarde distinto. Para que no se use para llenar de correos a alguien, hay un tope por conexión y otro
// por correo.

export type RecoverState = { sent: true; email: string } | { error: string; email?: string } | undefined;

const MAX_RECOVERIES_PER_IP = 8; // en 15 minutos
const MAX_RECOVERIES_PER_EMAIL = 3; // en 60 minutos

export async function requestPasswordReset(_prev: RecoverState, formData: FormData): Promise<RecoverState> {
  const typed = String(formData.get("email") ?? "").trim().slice(0, 254);
  const email = normalizeEmail(typed);
  if (!email) return { error: "Escribe tu correo completo, por ejemplo nombre@correo.com.", email: typed };
  // Sin correo configurado no hay cómo mandar nada: se dice con claridad (no revela ninguna cuenta).
  if (!mailConfigured()) {
    return { error: "Por ahora este sitio no puede mandar correos. Pídele a quien administra el archivo que te envíe un enlace nuevo.", email: typed };
  }

  const ip = await clientIp();
  if ((await countRecent("recuperacion_pedida", { ip }, 15)) >= MAX_RECOVERIES_PER_IP) {
    await logSecurity("conexion_limitada", { email, ip });
    return { error: "Hubo demasiados pedidos desde esta conexión. Espera 15 minutos y vuelve a probar.", email: typed };
  }

  await logSecurity("recuperacion_pedida", { email, ip });
  // El pedido recién anotado ya cuenta: del cuarto en una hora en adelante no se manda otro correo.
  const pedidos = await countRecent("recuperacion_pedida", { email }, 60);
  if (pedidos <= MAX_RECOVERIES_PER_EMAIL) {
    const base = await siteBase();
    after(() => sendRecovery(email, base, ip));
  }
  return { sent: true, email: typed };
}

/** Si el correo tiene cuenta, crea el enlace y lo manda. Nunca lanza: corre después de responder. */
async function sendRecovery(email: string, base: string, ip: string | null): Promise<void> {
  try {
    const treeId = await getDefaultTreeId();
    if (!treeId) return;
    const member = await findMemberByEmail(treeId, email);
    if (!member) return;
    const reset = await createPasswordReset({ treeId, userId: member.id, invitedBy: null });
    if (!reset.ok) return;
    const link = await inviteLink(reset.token, base);
    const sent = await sendMail({ to: member.email, ...resetEmail({ name: member.name, link, hours: RESET_VALID_HOURS, own: { email: member.email } }) });
    await markInvitationSent(reset.id, sent.ok ? null : sent.error);
    await logSecurity("enlace_contrasena_creado", { userId: member.id, email: member.email, ip, detail: { origen: "recuperacion", enviado: sent.ok } });
  } catch (err) {
    console.error("[recuperación] no se pudo mandar el enlace:", err instanceof Error ? err.message : err);
  }
}
