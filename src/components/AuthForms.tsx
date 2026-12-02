"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { acceptInvite, login, requestPasswordReset } from "@/app/actions/auth";
import { Button, Field, LinkButton, Notice } from "./ui";

// Pantallas de entrada con la guía de estilo: campos con borde, un solo botón
// negro y mensajes en tono de conversación.

function Submit({ pending, idle, busy }: { pending: boolean; idle: string; busy: string }) {
  return (
    <div className="pt-2">
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? busy : idle}
      </Button>
    </div>
  );
}

/** Casilla con palabras: mostrar lo que se escribe, para quien no ve bien los puntos. */
function ShowPassword({ shown, onChange }: { shown: boolean; onChange: (shown: boolean) => void }) {
  return (
    <label className="flex min-h-12 cursor-pointer items-center gap-3 text-lg">
      <input
        type="checkbox"
        checked={shown}
        onChange={(e) => onChange(e.target.checked)}
        className="h-6 w-6 accent-ink"
      />
      Mostrar lo que escribo
    </label>
  );
}

export function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);
  const [shown, setShown] = useState(false);
  return (
    <form action={action} className="flex flex-col gap-5">
      <Field
        id="email"
        name="email"
        label="Correo electrónico"
        type="email"
        placeholder="nombre@correo.com"
        autoComplete="username"
        required
        autoFocus
        defaultValue={state?.email}
      />
      <div className="flex flex-col gap-1.5">
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor="password" className="text-[1.125rem] font-bold">
            Contraseña
          </label>
          <Link href="/recuperar" className="inline-flex min-h-11 items-center text-base font-bold text-ink underline decoration-2 underline-offset-4 hover:text-terra">
            ¿La olvidaste?
          </Link>
        </div>
        <div className="relative">
          <input
            id="password"
            name="password"
            type={shown ? "text" : "password"}
            autoComplete="current-password"
            required
            className="min-h-12 w-full rounded-lg border-2 border-[#8f8a80] bg-white py-2 pl-3.5 pr-28 text-[1.125rem] text-ink focus:border-ink"
          />
          <button
            type="button"
            onClick={() => setShown((v) => !v)}
            aria-pressed={shown}
            className="absolute right-1.5 top-1/2 flex min-h-10 -translate-y-1/2 items-center rounded-md bg-adobe-2 px-3.5 text-base font-bold text-ink hover:bg-line"
          >
            {shown ? "Ocultar" : "Mostrar"}
          </button>
        </div>
      </div>
      <label className="flex min-h-12 cursor-pointer items-center gap-3 text-lg">
        <input type="checkbox" name="remember" defaultChecked className="h-6 w-6 shrink-0 accent-ink" />
        Mantener la sesión abierta en este equipo
      </label>
      {state?.error && <Notice kind="aviso">{state.error}</Notice>}
      <div className="pt-1">
        <Button type="submit" disabled={pending} className="w-full">
          {pending ? "Entrando…" : "Entrar"}
        </Button>
      </div>
    </form>
  );
}

/** Pedir el enlace para elegir otra contraseña. Tras enviar, la misma pantalla dice qué pasó y qué hacer si no llega. */
export function RecoverForm({ hours }: { hours: number }) {
  const [state, action, pending] = useActionState(requestPasswordReset, undefined);
  // Quien se equivocó de correo vuelve al formulario; el próximo envío trae un estado nuevo y lo reemplaza.
  const [dismissed, setDismissed] = useState<unknown>(null);
  const aviso = useRef<HTMLHeadingElement>(null);
  const sent = state && "sent" in state && state !== dismissed ? state : null;
  // Al aparecer la confirmación el foco pasa a ella: sin esto, quien usa teclado o lector de pantalla se queda en un botón que ya no está.
  useEffect(() => {
    if (sent) aviso.current?.focus();
  }, [sent]);

  if (sent) {
    return (
      <div className="flex flex-col gap-5">
        <Notice kind="listo">
          <h2 ref={aviso} tabIndex={-1} className="text-[1.25rem] font-bold focus:!outline-none">Revisa tu correo.</h2>
          <p className="mt-1">
            Si <strong className="break-all">{sent.email}</strong> está en el archivo, te mandamos un enlace para elegir otra contraseña.
          </p>
        </Notice>
        <ul className="zb-texto flex list-disc flex-col gap-2 pl-6">
          <li>Puede tardar un par de minutos. Mira también en spam o en promociones.</li>
          <li>El enlace sirve una sola vez y vence en {hours} horas.</li>
          <li>Si pediste varios, usa el último que te llegó.</li>
        </ul>
        <LinkButton href="/login" className="w-full">Volver a entrar</LinkButton>
        <button
          type="button"
          onClick={() => setDismissed(state)}
          className="inline-flex min-h-12 items-center self-start text-lg font-bold underline decoration-2 underline-offset-4 hover:text-terra"
        >
          ¿Escribiste mal el correo? Escríbelo otra vez
        </button>
      </div>
    );
  }

  const error = state && "error" in state ? state : null;
  return (
    <form action={action} className="flex flex-col gap-5">
      <Field
        id="email"
        name="email"
        label="Correo electrónico"
        type="email"
        placeholder="nombre@correo.com"
        autoComplete="username"
        required
        autoFocus
        defaultValue={error?.email}
        hint="El mismo con el que te invitaron."
      />
      {error && <Notice kind="aviso">{error.error}</Notice>}
      <Submit pending={pending} idle="Enviarme el enlace" busy="Enviando…" />
      <Link href="/login" className="inline-flex min-h-12 items-center self-start text-lg font-bold underline decoration-2 underline-offset-4 hover:text-terra">
        Mejor recordé: volver a entrar
      </Link>
    </form>
  );
}

export function AcceptInviteForm({
  token,
  kind,
  email,
  personName,
  minLength,
}: {
  token: string;
  kind: "invite" | "reset";
  email: string;
  /** Nombre de la persona del árbol a la que apunta la invitación: si viene, no se pide el nombre. */
  personName?: string | null;
  minLength: number;
}) {
  const [state, action, pending] = useActionState(acceptInvite, undefined);
  const [shown, setShown] = useState(false);
  const type = shown ? "text" : "password";
  return (
    <form action={action} className="flex flex-col gap-5">
      <input type="hidden" name="token" value={token} />
      <div className="flex flex-col gap-1.5">
        <span className="text-[1.125rem] font-bold">Tu correo</span>
        <p className="break-all rounded-lg bg-adobe-2 px-3.5 py-3 text-[1.125rem]">{email}</p>
        {/* Para que el navegador guarde la contraseña junto al correo correcto. */}
        <input type="hidden" name="username" autoComplete="username" value={email} readOnly />
      </div>
      {kind === "invite" && personName && (
        <div className="flex flex-col gap-1.5">
          <span className="text-[1.125rem] font-bold">Tu nombre en el archivo</span>
          <p className="rounded-lg bg-adobe-2 px-3.5 py-3 text-[1.125rem]">{personName}</p>
          <p className="zb-apoyo">Es quien eres en el árbol. Si no es tu nombre, avísale a quien te invitó.</p>
        </div>
      )}
      {kind === "invite" && !personName && (
        <Field
          id="name"
          name="name"
          label="Tu nombre"
          autoComplete="name"
          required
          maxLength={80}
          defaultValue={state?.name}
          hint="Aparece junto a los cambios que hagas."
        />
      )}
      <Field
        id="password"
        name="password"
        label={kind === "reset" ? "Tu contraseña nueva" : "Elige una contraseña"}
        type={type}
        autoComplete="new-password"
        required
        minLength={minLength}
        autoFocus={kind === "reset" || Boolean(personName)}
        hint={`Al menos ${minLength} letras o números.`}
      />
      <Field
        id="confirm"
        name="confirm"
        label="Escríbela otra vez"
        type={type}
        autoComplete="new-password"
        required
        minLength={minLength}
      />
      <ShowPassword shown={shown} onChange={setShown} />
      {state?.error && <Notice kind="aviso">{state.error}</Notice>}
      <Submit
        pending={pending}
        idle={kind === "reset" ? "Guardar y entrar" : "Crear mi cuenta y entrar"}
        busy="Guardando…"
      />
    </form>
  );
}
