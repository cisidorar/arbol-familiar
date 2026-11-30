/**
 * Ordena los textos de la rama de Juana del Carmen Barroso Ruz (30 nov 2026), con lo que dicen las actas ya
 * transcritas. Cada explicación parte con lo que entiende cualquiera y deja después las dudas. No cambia fechas,
 * nombres, vínculos ni fotos de lugar. Antes de escribir guarda lo que había.
 *
 *   npx tsx scripts/ordenar-rama-barroso.ts            (prueba: muestra antes y después, y lo deshace)
 *   npx tsx scripts/ordenar-rama-barroso.ts --apply    (escribe)
 */
import pg from "pg";
import { config } from "dotenv";
import { writeFileSync } from "node:fs";
config({ path: ".env.local", quiet: true });

/** [id del hecho (8 primeros), texto nuevo] */
const HECHOS: [string, string][] = [
  [
    "269b47da",
    "Nació en Romeral. Las actas no coinciden en el día: la inscripción civil (nº 360, del 25 de mayo de 1891) dice que nació el 16 de mayo a las ocho de la noche, pero su bautismo está anotado antes, el 5 de mayo. La ficha usa el 15 de abril, que sale del bautismo. Falta revisar el acta del bautismo.",
  ],
  [
    "8a2383fc",
    "Nació en Curicó, hacia 1849. Las actas dan distintas edades. Al casarse por el civil (1890) declaró 41 años, y al inscribir a su hija (1891), 42: ambas apuntan a 1849.\nDudas: la información matrimonial de 1890 parece decir 39 años (hacia 1851), y las inscripciones de otras hijas dan 50 años en 1892 y 65 en 1900. Además, Juana Ibarra, que las actas nombran como su madre, fue sepultada en febrero de 1847. Falta aclararlo.",
  ],
  [
    "741eee74",
    "Al casarse por el civil, en agosto de 1890, declaró 26 años (nació hacia 1864). La información matrimonial de julio parece decir 23 o 25.",
  ],
  [
    "f3bacad8",
    "Declaraciones previas al casamiento, en la parroquia de San José de Curicó (nº 265). Juan de Dios dice ser hijo legítimo de Fermín Ruz y Juana Ibarra; María, de Juan Martínez y Francisca Ruz. Las edades no se leen con seguridad. Solo tenemos la primera página.",
  ],
  [
    "215169f9",
    "Matrimonio civil, inscripción nº 108, a las doce y media. Juan de Dios, 41 años, monturero, vivía en Romeral desde hacía ocho años. María, 26 años, de Romeral, no sabía firmar.",
  ],
  ["71a372f8", "Sepultada a los 28 años. El libro de sepulturas dice que estaba casada con Fermín Ruz y que se confesó."],
  ["4dac72c0", "Inscripción nº 294, circunscripción Guaico (1910)."],
  ["c9ab3bd6", "Se casaron a las 10:30. Inscripción nº 372, circunscripción Portales."],
];

/** Fuentes que hoy se llaman solo "familysearch.org": [id del hecho, nombre claro] */
const FUENTES: [string, string][] = [
  ["269b47da", "Inscripción civil de nacimiento nº 360, Curicó, 25 de mayo de 1891 (FamilySearch)"],
  ["6593a3d3", "Bautismo en la parroquia de San José de Curicó, 5 de mayo de 1891 (índice de FamilySearch)"],
];

const TESTIGOS_MATRIMONIO = ["José del C. López", "José Hernández"];
const NOTA_REVISAR = "Acta civil ya leída. Falta aclarar las fechas de Juan de Dios: las edades no coinciden y Juana Ibarra fue sepultada en 1847.";
const TITULO_BAUTIZO = "Bautizo de Juan de Dios López, Tutuquén [?], 1843 (hijo de Fermín López y Juana Ibarra; ¿es nuestro Juan de Dios Ruz?)";

async function main() {
  const apply = process.argv.includes("--apply");
  const url = (process.env.DATABASE_URL || process.env.SUPABASE_DATABASE_URL)!;
  const c = new pg.Client({ connectionString: url, ssl: /localhost|127\.0\.0\.1/.test(url) ? false : { rejectUnauthorized: false } });
  await c.connect();
  const antes: Record<string, unknown>[] = [];
  const uno = async (sql: string, args: unknown[], que: string) => {
    const { rows } = await c.query(sql, args);
    if (rows.length !== 1) throw new Error(`${que}: esperaba 1 y hay ${rows.length}`);
    return rows[0];
  };
  const cambio = (que: string, viejo: unknown, nuevo: unknown) => console.log(`\n## ${que}\n  ANTES : ${viejo ?? "(vacío)"}\n  DESPUÉS: ${nuevo ?? "(vacío)"}`);
  try {
    await c.query("begin");
    for (const [id, texto] of HECHOS) {
      const e = await uno(
        `select e.id, e.event_type, e.description, e.origin, coalesce(n.display_name, (select string_agg(n2.display_name, ' y ') from families f join person_names n2 on n2.person_id in (f.partner1_id, f.partner2_id) and n2.is_primary where f.id = e.family_id)) quien
           from events e left join person_names n on n.person_id = e.person_id and n.is_primary where left(e.id::text, 8) = $1`,
        [id], id,
      );
      antes.push({ tabla: "events", id: e.id, description: e.description, origin: e.origin });
      cambio(`${e.quien} · ${e.event_type}`, e.description, texto);
      // "manual": una nueva importación no pisa lo corregido.
      await c.query(`update events set description = $2, origin = 'manual', updated_at = now() where id = $1`, [e.id, texto]);
    }
    for (const [evento, titulo] of FUENTES) {
      const s = await uno(
        `select s.id, s.title, (select count(*)::int from citations x where x.source_id = s.id) usos from citations ci join sources s on s.id = ci.source_id
          where left(ci.event_id::text, 8) = $1 and s.title = 'familysearch.org'`, [evento], `fuente ${evento}`,
      );
      if (s.usos !== 1) throw new Error(`fuente ${evento}: la usan ${s.usos} hechos; no la renombro`);
      antes.push({ tabla: "sources", id: s.id, title: s.title });
      cambio(`Nombre de fuente (${evento})`, s.title, titulo);
      await c.query(`update sources set title = $2 where id = $1`, [s.id, titulo]);
    }
    const m = await uno(`select id, needs_review, review_note from events where left(id::text, 8) = '215169f9'`, [], "matrimonio");
    antes.push({ tabla: "events", id: m.id, review_note: m.review_note });
    cambio("Matrimonio 1890 · pendiente por revisar", m.review_note, NOTA_REVISAR);
    await c.query(`update events set review_note = $2 where id = $1 and needs_review`, [m.id, NOTA_REVISAR]);
    const hay = (await c.query(`select name_text from event_participants where event_id = $1`, [m.id])).rows.map((r) => r.name_text);
    if (hay.length) throw new Error("el matrimonio ya tiene participantes");
    for (const [i, nombre] of TESTIGOS_MATRIMONIO.entries()) {
      await c.query(`insert into event_participants (tree_id, event_id, role, name_text, position) select tree_id, id, 'Testigo', $2, $3 from events where id = $1`, [m.id, nombre, i]);
    }
    antes.push({ tabla: "event_participants", event_id: m.id, agregados: TESTIGOS_MATRIMONIO });
    cambio("Matrimonio 1890 · testigos", null, TESTIGOS_MATRIMONIO.join(", "));

    const j = await uno(`select p.id, p.notes from persons p join person_names n on n.person_id = p.id and n.is_primary where n.display_name = 'Juana Ibarra' and left(p.id::text, 8) = '1ba5ca53'`, [], "Juana Ibarra");
    if (!/^https?:\/\/\S*XS6D-WLXP\S*$/.test((j.notes ?? "").trim())) throw new Error("las notas de Juana Ibarra cambiaron");
    // El mismo registro ya está como fuente de su sepultura.
    await uno(`select 1 from citations ci join sources s on s.id = ci.source_id where left(ci.event_id::text, 8) = '71a372f8' and s.url like '%XS6D-WLXP%'`, [], "fuente de la sepultura");
    antes.push({ tabla: "persons", id: j.id, notes: j.notes });
    cambio("Juana Ibarra · notas (el enlace ya está como fuente de su sepultura)", j.notes, null);
    await c.query(`update persons set notes = null where id = $1`, [j.id]);

    const f = await uno(`select id, title from media where left(id::text, 8) = '7a861c36'`, [], "foto 1843");
    antes.push({ tabla: "media", id: f.id, title: f.title });
    cambio("Título de la foto de 1843", f.title, TITULO_BAUTIZO);
    await c.query(`update media set title = $2 where id = $1`, [f.id, TITULO_BAUTIZO]);

    if (apply) {
      const copia = "data/rama-barroso-antes.json";
      writeFileSync(copia, JSON.stringify(antes, null, 1), { flag: "wx" });
      await c.query("commit");
      console.log(`\nGuardado. Lo anterior quedó en ${copia}`);
    } else {
      await c.query("rollback");
      console.log("\nPrueba correcta. No se guardó nada.");
    }
  } catch (e) {
    await c.query("rollback");
    throw e;
  } finally {
    await c.end();
  }
}
main();
