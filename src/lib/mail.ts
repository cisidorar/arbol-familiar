// Envío de correos con Resend (https://resend.com), por su API HTTP: sin
// dependencias nuevas. Solo para el servidor.
//
// Variables de entorno:
//   RESEND_API_KEY  clave de la API de Resend (re_...)
//   MAIL_FROM       remitente con el dominio verificado en Resend,
//                   por ejemplo: Archivo Zamora Balcázar <archivo@tudominio.cl>
// Sin ellas no se envía nada y la app sigue mostrando el enlace para copiarlo.

export type MailResult = { ok: true } | { ok: false; error: string };

export function mailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.MAIL_FROM);
}

export async function sendMail(msg: { to: string; subject: string; html: string; text: string }): Promise<MailResult> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.MAIL_FROM;
  if (!key || !from) return { ok: false, error: "El envío de correos no está configurado." };
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [msg.to], subject: msg.subject, html: msg.html, text: msg.text }),
      signal: AbortSignal.timeout(10_000),
    });
    if (res.ok) return { ok: true };
    const body = (await res.json().catch(() => null)) as { message?: string } | null;
    return { ok: false, error: (body?.message ?? `Resend respondió ${res.status}`).slice(0, 300) };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message.slice(0, 300) : "No se pudo conectar con Resend." };
  }
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

// Colores y tipografías del sitio (ver globals.css). Los correos no cargan fuentes web: se usan las mismas
// familias con sus alternativas de sistema (Rockwell/Georgia para los títulos, Courier para el nombre del archivo).
// Ningún texto baja de 16 px (ver DESIGN.md): muchos parientes son mayores.
const C = { ink: "#1a1816", gris: "#4a4740", adobe: "#f4e9d3", adobe2: "#e9d8b6", teja: "#a8432a", burdeos: "#6e1f2e", trigo: "#d9a441", ficha: "#fffdf8" };
const SLAB = "'Zilla Slab','Rockwell','Roboto Slab',Georgia,'Times New Roman',serif";
const BODY = "'Atkinson Hyperlegible',-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const TYPE = "'Special Elite','Courier New',Courier,monospace";

function layout(o: {
  title: string;
  /** Texto que la bandeja de entrada muestra junto al asunto; no se ve al abrir el correo. */
  preview: string;
  paragraphs: string[];
  /** Un dato destacado, como una ficha del archivo (por ejemplo, quién eres en el árbol). */
  ficha?: { label: string; value: string };
  /** Párrafos que van después de la ficha (si no hay ficha, se suman a los de arriba). */
  after?: string[];
  button: { label: string; href: string };
  /** Por dónde se vuelve a entrar cuando el enlace del botón ya se usó. */
  comeBack?: { text: string; href: string };
  /** Líneas de apoyo bajo el botón. */
  notes: string[];
}): string {
  const { title, preview, ficha, button, comeBack, notes } = o;
  const para = (p: string) => `<p style="margin:0 0 15px;font-size:18px;line-height:1.55;color:${C.ink}">${p}</p>`;
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light only"><title>${esc(title)}</title></head>
<body style="margin:0;padding:0;background:${C.adobe};font-family:${BODY};color:${C.ink}">
<div style="display:none;max-height:0;max-width:0;overflow:hidden;opacity:0;mso-hide:all;font-size:1px;line-height:1px;color:${C.adobe}">${esc(preview)}${"&#8199;&#847; ".repeat(60)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="${C.adobe}" style="background:${C.adobe}"><tr><td align="center" style="padding:28px 12px 36px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
<tr><td align="center" style="padding:0 0 18px">
<p style="margin:0;font-family:${TYPE};font-size:16px;letter-spacing:.14em;text-transform:uppercase;color:${C.burdeos}">Archivo Zamora Balcázar</p>
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:10px auto 0"><tr><td width="64" height="2" bgcolor="${C.burdeos}" style="font-size:0;line-height:0">&nbsp;</td><td width="14" align="center" style="font-size:0;line-height:0"><span style="display:inline-block;width:7px;height:7px;border-radius:50%;background:${C.trigo}"></span></td><td width="64" height="2" bgcolor="${C.burdeos}" style="font-size:0;line-height:0">&nbsp;</td></tr></table>
</td></tr>
<tr><td bgcolor="${C.ficha}" style="background:${C.ficha};border:2px solid ${C.ink};border-radius:18px;padding:0;overflow:hidden">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="padding:28px 28px 30px">
<h1 style="margin:0 0 18px;font-family:${SLAB};font-size:30px;line-height:1.15;font-weight:bold;color:${C.ink}">${esc(title)}</h1>
${o.paragraphs.map(para).join("\n")}
${
  ficha
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:6px 0 18px"><tr><td bgcolor="${C.adobe}" style="background:${C.adobe};border-radius:12px;padding:14px 18px"><p style="margin:0 0 4px;font-size:16px;line-height:1.4;font-weight:bold;color:${C.gris}">${esc(ficha.label)}</p><p style="margin:0;font-family:${SLAB};font-size:22px;line-height:1.25;font-weight:bold;color:${C.ink}">${esc(ficha.value)}</p></td></tr></table>`
    : ""
}
${(o.after ?? []).map(para).join("\n")}
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:22px 0 8px"><tr><td align="center" bgcolor="${C.teja}" style="background:${C.teja};border:4px solid ${C.burdeos};border-radius:999px"><a href="${esc(button.href)}" style="display:inline-block;padding:13px 30px;font-family:${BODY};font-size:20px;font-weight:bold;color:${C.adobe};text-decoration:none">${esc(button.label)} &rarr;</a></td></tr></table>
${
  comeBack
    ? `<p style="margin:16px 0 0;font-size:18px;line-height:1.55;color:${C.ink}">${esc(comeBack.text)}<br><a href="${esc(comeBack.href)}" style="color:${C.burdeos};font-weight:bold;word-break:break-all">${esc(comeBack.href)}</a></p>`
    : ""
}
${notes.map((n) => `<p style="margin:16px 0 0;font-size:16px;line-height:1.5;color:${C.gris}">${esc(n)}</p>`).join("\n")}
</td></tr>
<tr><td style="border-top:2px dashed ${C.adobe2};padding:16px 28px 18px"><p style="margin:0;font-size:16px;line-height:1.5;color:${C.gris}">Si el botón no funciona, copia este enlace en el navegador:<br><a href="${esc(button.href)}" style="color:${C.burdeos};word-break:break-all">${esc(button.href)}</a></p></td></tr></table>
</td></tr>
<tr><td align="center" style="padding:20px 0 0"><p style="margin:0;font-size:16px;line-height:1.5;color:${C.gris}">Hecho en familia</p></td></tr>
</table></td></tr></table></body></html>`;
}

export function inviteEmail(o: { inviter: string; link: string; days: number; personName: string | null }) {
  const title = `${o.inviter} te invitó al archivo de la familia`;
  const intro =
    "El Archivo Zamora Balcázar es privado y solo se entra con invitación. Ahí está el árbol de la familia, con nombres, fechas, lugares e historias de nuestros antepasados.";
  // Con la persona del árbol elegida, la página del enlace ya trae el nombre y solo pide la contraseña.
  const how = o.personName
    ? "Para crear tu cuenta solo tienes que elegir una contraseña. Al entrar verás a tu familia desde tu propia ficha."
    : "Para crear tu cuenta solo tienes que escribir tu nombre y elegir una contraseña.";
  // El enlace de la invitación sirve una vez: hay que dejar por dónde se vuelve.
  const loginUrl = o.link.replace(/\/invitacion\/[^/]*$/, "/login");
  const expires = `El enlace de este correo sirve una sola vez y vence en ${o.days} días.`;
  const comeBack = "Después, para volver a entrar, usa este correo y tu contraseña en:";
  const help = `Este correo no recibe respuestas. Si tienes dudas, pregúntale a ${o.inviter}. Si no esperabas la invitación, puedes ignorarla.`;
  return {
    subject: title,
    html: layout({
      title,
      preview: `${o.personName ? "Ya estás en el árbol. " : ""}Crea tu cuenta: el enlace vence en ${o.days} días.`,
      paragraphs: [esc(intro)],
      ficha: o.personName ? { label: "En el árbol eres", value: o.personName } : undefined,
      after: [esc(how)],
      button: { label: "Crear mi cuenta", href: o.link },
      comeBack: { text: comeBack, href: loginUrl },
      notes: [expires, help],
    }),
    text: `${[title, intro, ...(o.personName ? [`En el árbol eres: ${o.personName}.`] : []), how].join("\n\n")}\n\nCrea tu cuenta aquí: ${o.link}\n\n${expires}\n\n${comeBack} ${loginUrl}\n\n${help}`,
  };
}

export function resetEmail(o: {
  name: string;
  link: string;
  hours: number;
  /** Lo pidió la propia persona desde «¿La olvidaste?», no quien administra: cambia el texto y muestra la cuenta. */
  own?: { email: string };
}) {
  if (o.own) {
    const hello = o.name ? `Hola, ${o.name}.` : "Hola.";
    const lines = [`${hello} Pediste cambiar tu contraseña del Archivo Zamora Balcázar. Toca el botón y elige una nueva: con ella vuelves a entrar.`];
    const notes = [
      `El enlace sirve una sola vez y vence en ${o.hours} horas.`,
      "Al guardar la contraseña nueva se cierran las sesiones que tengas abiertas en otros aparatos.",
      "¿No fuiste tú? Ignora este correo: tu contraseña sigue igual. Este correo no recibe respuestas.",
    ];
    return {
      subject: "Tu enlace para elegir una contraseña nueva",
      html: layout({
        title: "Elige una contraseña nueva",
        preview: `Sirve una sola vez y vence en ${o.hours} horas.`,
        paragraphs: lines.map(esc),
        ficha: { label: "Tu cuenta", value: o.own.email },
        button: { label: "Elegir mi contraseña", href: o.link },
        notes,
      }),
      text: `${lines.join("\n\n")}\n\nTu cuenta: ${o.own.email}\n\nElige tu contraseña aquí: ${o.link}\n\n${notes.join("\n\n")}`,
    };
  }
  const lines = [
    `Hola, ${o.name}. Quien administra el Archivo Zamora Balcázar te mandó este enlace para que elijas una contraseña nueva.`,
  ];
  const notes = [
    `El enlace sirve una sola vez y vence en ${o.hours} horas.`,
    "Este correo no recibe respuestas. Si no lo pediste, avísale a quien administra el archivo.",
  ];
  return {
    subject: "Elige una contraseña nueva para el archivo familiar",
    html: layout({
      title: "Contraseña nueva",
      preview: `El enlace para elegirla vence en ${o.hours} horas.`,
      paragraphs: lines.map(esc),
      button: { label: "Elegir contraseña", href: o.link },
      notes,
    }),
    text: `${lines.join("\n\n")}\n\nElige tu contraseña aquí: ${o.link}\n\n${notes.join("\n\n")}`,
  };
}
