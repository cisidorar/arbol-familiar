/**
 * Saca de la base las fotos de actas que usan las historias y las deja como archivos del sitio
 * (public/historias/actas/<id>.<ext>), para que se vean sin cuenta y sigan viéndose aunque la base se apague.
 * Escribe también src/lib/historias/actas-publicas.ts, que dice cuáles se publican.
 *
 *   npm run db:actas-historias
 *
 * Solo lee la base. No publica nada por sí solo: los archivos salen al público cuando se hace commit y push.
 * Una foto ligada a una persona viva NO se exporta (misma regla que ya usa la app: privacy.ts).
 */
import "dotenv/config";
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { getPool } from "../src/lib/db/pool";
import { fotosDeHistorias } from "../src/lib/historias";
import { photoVisibleSql } from "../src/lib/privacy";

const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const CARPETA = join(process.cwd(), "public", "historias", "actas");
const MANIFIESTO = join(process.cwd(), "src", "lib", "historias", "actas-publicas.ts");

async function main() {
  const pool = getPool();
  const usadas = fotosDeHistorias();
  const ids = [...new Set(usadas.map((u) => u.fotoId))];

  const { rows } = await pool.query(
    `select m.id::text as id, m.title, f.content_type, f.data,
            (select string_agg(coalesce(pn.display_name, '?') || case when vp.is_living then ' (VIVA)' else '' end, ', ')
               from media_links vl join persons vp on vp.id = vl.person_id
               left join person_names pn on pn.person_id = vp.id and pn.is_primary
              where vl.media_id = m.id) as personas,
            (${photoVisibleSql(false)}) as visible
       from media m join media_files f on f.media_id = m.id
      where m.id = any($1::uuid[])`,
    [ids],
  );

  rmSync(CARPETA, { recursive: true, force: true });
  mkdirSync(CARPETA, { recursive: true });

  const publicas: Record<string, string> = {};
  let bytes = 0;
  for (const r of rows) {
    const ext = EXT[r.content_type];
    const donde = usadas.filter((u) => u.fotoId === r.id).map((u) => `${u.historia.slug} ${u.anio}`).join(", ");
    if (!r.visible || !ext) {
      console.log(`NO se exporta ${r.id} (${donde}): ${!ext ? `tipo ${r.content_type}` : "ligada a una persona viva"}`);
      continue;
    }
    writeFileSync(join(CARPETA, `${r.id}.${ext}`), r.data);
    publicas[r.id] = `/historias/actas/${r.id}.${ext}`;
    bytes += r.data.length;
    console.log(`ok  ${donde.padEnd(26)} ${(r.data.length / 1024).toFixed(0).padStart(5)} KB  ${r.title ?? ""}  [${r.personas ?? "sin personas ligadas"}]`);
  }
  for (const id of ids) if (!rows.some((r) => r.id === id)) console.log(`FALTA ${id}: la foto ya no está en el archivo`);

  const lineas = Object.entries(publicas).map(([id, src]) => `  "${id}": "${src}",`);
  writeFileSync(
    MANIFIESTO,
    `// Generado por scripts/exportar-actas-historias.ts: no se edita a mano.\n// Las fotos de actas de las historias que se ven sin cuenta (archivos en public/historias/actas/).\n\nexport const ACTAS_PUBLICAS: Record<string, string> = {\n${lineas.join("\n")}\n};\n`,
  );
  console.log(`\n${Object.keys(publicas).length} de ${ids.length} fotos listas, ${(bytes / 1024 / 1024).toFixed(1)} MB en public/historias/actas/`);
  await pool.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
