import { getPool } from "@/lib/db/pool";
import { compararDatos, type Cambio } from "@/lib/historias/cambios";
import type { Historia } from "@/lib/historias/tipos";

/** Revisa en la base las fechas de las que depende una historia. Solo para quien puede editar. */
export async function datosCambiados(historia: Historia, treeId: string): Promise<Cambio[]> {
  const ids = [...new Set(historia.datos.map((d) => d.personaId))];
  if (!ids.length) return [];
  const { rows } = await getPool().query(
    `select p.id as "personaId", e.event_type as hecho, to_char(e.date_from, 'YYYY-MM-DD') as fecha
       from persons p
       join events e on e.person_id = p.id
         or e.family_id in (select f.id from families f where f.partner1_id = p.id or f.partner2_id = p.id)
      where p.tree_id = $1 and p.id = any($2::uuid[])`,
    [treeId, ids],
  );
  return compararDatos(historia, rows);
}
