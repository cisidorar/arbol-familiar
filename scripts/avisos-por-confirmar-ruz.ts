/**
 * Aviso simple en las fichas de Juana Ibarra y Juan de Dios Ruz sobre las fechas que no calzan (30 nov 2026).
 * Solo escribe las notas, y solo si están vacías. No cambia fechas ni quiénes figuran como padres.
 *
 *   npx tsx scripts/avisos-por-confirmar-ruz.ts            (prueba)
 *   npx tsx scripts/avisos-por-confirmar-ruz.ts --apply    (escribe)
 */
import pg from "pg";
import { config } from "dotenv";
config({ path: ".env.local", quiet: true });

const AVISOS: [id: string, nombre: string, texto: string][] = [
  [
    "1ba5ca53",
    "Juana Ibarra",
    "Por confirmar: las actas de 1890 la nombran como madre de Juan de Dios Ruz, pero ella fue sepultada en febrero de 1847 y él habría nacido hacia 1849. Las fechas no calzan. El bautizo de 1843 es de un niño llamado Juan de Dios López: no sabemos si es él.",
  ],
  [
    "39fe1013",
    "Juan de Dios Ruz Ibarra",
    "Por confirmar: las actas de 1890 nombran como su madre a Juana Ibarra, pero la Juana Ibarra del archivo fue sepultada en febrero de 1847, antes de la fecha en que él habría nacido (hacia 1849). Puede que alguna fecha esté mal o que sea otra Juana Ibarra.",
  ],
];

async function main() {
  const apply = process.argv.includes("--apply");
  const url = (process.env.DATABASE_URL || process.env.SUPABASE_DATABASE_URL)!;
  const c = new pg.Client({ connectionString: url, ssl: /localhost|127\.0\.0\.1/.test(url) ? false : { rejectUnauthorized: false } });
  await c.connect();
  try {
    await c.query("begin");
    for (const [id, nombre, texto] of AVISOS) {
      const r = await c.query(
        `update persons p set notes = $3, edited_at = now() from person_names n
          where n.person_id = p.id and n.is_primary and left(p.id::text, 8) = $1 and n.display_name = $2 and coalesce(p.notes, '') = ''`,
        [id, nombre, texto],
      );
      if (r.rowCount !== 1) throw new Error(`${nombre}: esperaba 1 ficha sin notas y hay ${r.rowCount}`);
      console.log(`${nombre}:\n  ${texto}`);
    }
    await c.query(apply ? "commit" : "rollback");
    console.log(apply ? "\nGuardado (antes las notas estaban vacías)." : "\nPrueba correcta. No se guardó nada.");
  } catch (e) {
    await c.query("rollback");
    throw e;
  } finally {
    await c.end();
  }
}
main();
