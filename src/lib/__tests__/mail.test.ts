import { describe, expect, it } from "vitest";
import { resetEmail } from "../mail";

const base = { name: "Catalina", link: "https://www.zamorabalcazar.com/invitacion/abc123", hours: 48 };

describe("resetEmail pedido por la propia persona", () => {
  const mail = resetEmail({ ...base, own: { email: "cata@correo.cl" } });

  it("dice que ella lo pidió y muestra a qué cuenta corresponde", () => {
    expect(mail.subject).toBe("Tu enlace para elegir una contraseña nueva");
    expect(mail.html).toContain("Pediste cambiar tu contraseña");
    expect(mail.html).toContain("Tu cuenta");
    expect(mail.html).toContain("cata@correo.cl");
    expect(mail.html).not.toContain("Quien administra");
  });

  it("lleva el enlace, el plazo y qué hacer si no fue ella", () => {
    expect(mail.html).toContain(base.link);
    expect(mail.html).toContain("vence en 48 horas");
    expect(mail.html).toContain("¿No fuiste tú? Ignora este correo");
  });

  it("trae la versión en texto con lo mismo", () => {
    expect(mail.text).toContain(base.link);
    expect(mail.text).toContain("Tu cuenta: cata@correo.cl");
    expect(mail.text).toContain("vence en 48 horas");
  });

  it("no deja pasar HTML en el nombre", () => {
    const evil = resetEmail({ ...base, name: "<script>x</script>", own: { email: "a@b.cl" } });
    expect(evil.html).not.toContain("<script>x");
    expect(evil.html).toContain("&lt;script&gt;");
  });

  it("sin nombre, saluda sin dejar un hueco", () => {
    expect(resetEmail({ ...base, name: "", own: { email: "a@b.cl" } }).html).toContain("Hola. Pediste");
  });
});

describe("resetEmail que manda quien administra", () => {
  it("sigue igual que antes", () => {
    const mail = resetEmail(base);
    expect(mail.subject).toBe("Elige una contraseña nueva para el archivo familiar");
    expect(mail.html).toContain("Quien administra el Archivo Zamora Balcázar te mandó");
    expect(mail.html).not.toContain("Tu cuenta");
  });
});
