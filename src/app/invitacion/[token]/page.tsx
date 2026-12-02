import type { Metadata } from "next";
import AuthShell from "@/components/AuthShell";
import Link from "next/link";
import { LinkButton, Notice } from "@/components/ui";
import { AcceptInviteForm } from "@/components/AuthForms";
import { MIN_PASSWORD_LENGTH } from "@/lib/auth/password";
import { ROLE_HELP, ROLE_LABELS } from "@/lib/auth/roles";
import { getInvitation, markInvitationOpened } from "@/lib/data/users";

export const metadata: Metadata = {
  title: "Invitación · Archivo Zamora Balcázar",
  // El enlace lleva un token: que no quede en el "referer" de ningún otro sitio.
  referrer: "no-referrer",
};
export const dynamic = "force-dynamic";

export default async function InvitationPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const invitation = await getInvitation(token);
  // Para el estado en Administración: "abrió el enlace".
  if (invitation) await markInvitationOpened(token).catch(() => {});

  if (!invitation) {
    return (
      <AuthShell title="Este enlace ya no sirve" heading="Archivo Zamora Balcázar" lead="Cada enlace de invitación sirve una sola vez.">
        <Notice kind="aviso">
          Este enlace venció o ya se usó. Si ya creaste tu cuenta, no necesitas otro: entra con tu correo y tu contraseña. Si todavía no la
          creas, pídele un enlace nuevo a quien administra el archivo.
        </Notice>
        <div className="mt-6 flex flex-col items-start gap-4">
          <LinkButton href="/login">Entrar con mi cuenta</LinkButton>
          <Link href="/recuperar" className="inline-flex min-h-12 items-center text-[1.0625rem] font-bold underline decoration-2 underline-offset-4 hover:text-terra">
            Ya tengo cuenta y no recuerdo la contraseña: pedir un enlace nuevo
          </Link>
        </div>
      </AuthShell>
    );
  }

  const isReset = invitation.kind === "reset";
  return (
    <AuthShell
      heading={isReset ? "Elige una contraseña nueva." : "Te damos la bienvenida a la familia."}
      lead={isReset ? "Con ella volverás a entrar al archivo." : "Crea tu cuenta para recorrer el árbol y ayudar a completarlo."}
      title={isReset ? "Elige tu contraseña nueva" : "Te invitaron al archivo familiar"}
      intro={
        isReset
          ? `Hola${invitation.userName ? `, ${invitation.userName}` : ""}. Al guardarla se cerrarán las sesiones que tengas abiertas en otros aparatos.`
          : `${invitation.personName ? `Eres ${invitation.personName} en el árbol. ` : ""}Solo elige una contraseña. Entrarás como ${ROLE_LABELS[invitation.role].toLowerCase()}: ${ROLE_HELP[invitation.role].toLowerCase()}`
      }
    >
      <AcceptInviteForm token={token} kind={invitation.kind} email={invitation.email} personName={invitation.personName} minLength={MIN_PASSWORD_LENGTH} />
    </AuthShell>
  );
}
