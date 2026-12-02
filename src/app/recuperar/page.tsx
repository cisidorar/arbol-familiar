import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AuthShell from "@/components/AuthShell";
import { RecoverForm } from "@/components/AuthForms";
import { getSessionOptional } from "@/lib/auth/session";
import { RESET_VALID_HOURS } from "@/lib/data/users";

export const metadata: Metadata = { title: "Recupera tu contraseña · Archivo Zamora Balcázar" };
export const dynamic = "force-dynamic";

export default async function RecoverPage() {
  // Quien ya entró no la necesita; si quiere cambiarla, lo pide a quien administra.
  if (await getSessionOptional()) redirect("/inicio");
  return (
    <AuthShell
      title="Recupera tu contraseña"
      intro="Escribe el correo con el que te invitaron y te mandamos un enlace para elegir otra."
      heading="Sin apuro, familia."
      lead="Le pasa a todos. Elige una contraseña nueva y vuelve a entrar."
    >
      <RecoverForm hours={RESET_VALID_HOURS} />
    </AuthShell>
  );
}
