// Eliminar una foto de acta. Si está en varias fichas se puede quitar solo de una (la foto sigue en las demás);
// si era la única, se borra. Queda en el historial. Sin comprobar permisos: lo hace quien llama (la ruta de la API).

import type { PoolClient } from "pg";
import { getPool } from "../db/pool";
import { FICHA_PHOTO_PREFIX } from "../privacy";
import { logChange, transaction, type Actor } from "./edit";

export type PhotoFichas = { title: string; people: { id: string; name: string }[] };

/** En qué fichas está una foto: lo que se muestra antes de eliminarla. */
export async function photoFichas(treeId: string, mediaId: string, client?: PoolClient): Promise<PhotoFichas | null> {
  const db = client ?? getPool();
  const media = (
    await db.query(`select title from media where id = $1 and tree_id = $2 and original_url like $3`, [mediaId, treeId, `${FICHA_PHOTO_PREFIX}%`])
  ).rows[0];
  if (!media) return null;
  const { rows } = await db.query(
    `select distinct l.person_id as id, n.display_name as name from media_links l
       left join person_names n on n.person_id = l.person_id and n.is_primary
      where l.media_id = $1 and l.person_id is not null order by 2`,
    [mediaId],
  );
  return { title: media.title ?? "Foto de un documento", people: rows };
}

export type DeletePhotoResult = { ok: true; deleted: boolean } | { ok: false; status: 404 | 409; error: string };

/** Hace todo con el cliente que recibe; quien llama abre y cierra la transacción. */
export async function deletePhotoWith(
  client: PoolClient,
  treeId: string,
  mediaId: string,
  /** La ficha de la que se quita. null: eliminar la foto de todas. */
  onlyPersonId: string | null,
  actor: Actor,
): Promise<DeletePhotoResult> {
  // Dos personas eliminando a la vez: la segunda espera y ya no la encuentra.
  await client.query(`select 1 from media where id = $1 and tree_id = $2 for update`, [mediaId, treeId]);
  const photo = await photoFichas(treeId, mediaId, client);
  if (!photo) return { ok: false, status: 404, error: "No encontré esa foto. Puede que alguien ya la haya eliminado." };
  if (onlyPersonId && !photo.people.some((p) => p.id === onlyPersonId)) {
    return { ok: false, status: 409, error: "La foto ya no está en esa ficha. Recarga la página." };
  }
  const keeps = onlyPersonId !== null && photo.people.length > 1;
  const affected = onlyPersonId ? photo.people.filter((p) => p.id === onlyPersonId) : photo.people;

  for (const person of affected) {
    await logChange(client, {
      treeId, actor, personId: person.id, entity: "person", entityId: person.id, action: "update",
      before: { photoRemoved: photo.title, photoStays: keeps },
      after: { photoRemoved: photo.title, photoStays: keeps },
    });
  }

  if (keeps) {
    // También el vínculo con un hecho propio de esa persona; el de un hecho de pareja es de los dos y se queda.
    await client.query(`delete from media_links where media_id = $1 and (person_id = $2 or event_id in (select id from events where person_id = $2))`, [mediaId, onlyPersonId]);
  } else {
    // El archivo y todos sus vínculos se van con ella (on delete cascade).
    await client.query(`delete from media where id = $1 and tree_id = $2`, [mediaId, treeId]);
  }
  return { ok: true, deleted: !keeps };
}

export const deletePhoto = (treeId: string, mediaId: string, onlyPersonId: string | null, actor: Actor) =>
  transaction((client) => deletePhotoWith(client, treeId, mediaId, onlyPersonId, actor));
