// Pasar a una ficha una foto subida a una tarea: queda como foto de acta de una o más personas, con su título,
// su origen y, si se quiere, la transcripción. La foto sigue también en la tarea.

import { randomUUID } from "node:crypto";
import type { PoolClient } from "pg";
import { getPool } from "../db/pool";
import { FICHA_PHOTO_PREFIX } from "../privacy";
import { photoTitle, type PhotoKind } from "../photo-title";

export type PromoteInput = {
  imageId: string;
  personIds: string[];
  kind: PhotoKind;
  year: number | null;
  transcription: string | null;
  /** Ya se avisó que esta misma imagen está en otra ficha y se quiere guardar igual. */
  allowDuplicate: boolean;
};

export type PromoteResult =
  | { ok: true; title: string }
  | { ok: false; status: number; error: string; duplicate?: boolean };

export type NewPhoto = Omit<PromoteInput, "imageId"> & {
  contentType: string;
  data: Buffer;
  sourceUrl: string | null;
  /** El hecho desde el que se subió: la foto queda vinculada a él. */
  eventId?: string | null;
};

/** Guarda la foto en las fichas. Hace todo con el cliente que recibe; quien llama abre y cierra la transacción. */
export async function savePhotoWith(client: PoolClient, treeId: string, input: NewPhoto): Promise<PromoteResult> {
  const { rows: people } = await client.query(
    `select p.id, n.display_name from persons p join person_names n on n.person_id = p.id and n.is_primary
      where p.tree_id = $1 and p.id = any($2::uuid[])`,
    [treeId, input.personIds],
  );
  if (people.length !== input.personIds.length) return { ok: false, status: 404, error: "Alguna de las personas elegidas no está en el árbol." };
  if (input.eventId) {
    const event = await client.query(`select 1 from events where id = $1 and tree_id = $2`, [input.eventId, treeId]);
    if (!event.rowCount) return { ok: false, status: 404, error: "Ese hecho ya no existe. Recarga la ficha." };
  }

  // ¿Esta misma imagen (byte a byte) ya está en alguna ficha?
  const { rows: same } = await client.query(
    `select m.title, l.person_id, n.display_name from media m
       join media_files f on f.media_id = m.id
       join media_links l on l.media_id = m.id and l.person_id is not null
       left join person_names n on n.person_id = l.person_id and n.is_primary
      where m.tree_id = $1 and md5(f.data) = md5($2::bytea)`,
    [treeId, input.data],
  );
  const repeated = same.filter((s) => input.personIds.includes(s.person_id));
  if (repeated.length) {
    const who = [...new Set(repeated.map((r) => r.display_name))].join(", ");
    return { ok: false, status: 409, error: `Esta misma imagen ya está en la ficha de ${who}.` };
  }
  if (same.length && !input.allowDuplicate) {
    const who = [...new Set(same.map((r) => r.display_name))].join(", ");
    return {
      ok: false,
      status: 409,
      duplicate: true,
      error: `Esta misma imagen ya está en la ficha de ${who} («${same[0].title}»). Si es un acta que también nombra a quien elegiste, puedes guardarla igual.`,
    };
  }

  // En el orden en que se eligieron.
  const names = input.personIds.map((id) => people.find((p) => p.id === id)!.display_name as string);
  const title = photoTitle(input.kind, names, input.year);
  const id = randomUUID();
  await client.query(
    `insert into media (id, tree_id, storage_path, original_url, mime_type, file_size, title, transcription, source_url)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [id, treeId, `fichas/${id}`, `${FICHA_PHOTO_PREFIX}${id}`, input.contentType, input.data.length, title, input.transcription, input.sourceUrl],
  );
  await client.query(`insert into media_files (media_id, content_type, data) values ($1, $2, $3)`, [id, input.contentType, input.data]);
  for (const personId of input.personIds) await client.query(`insert into media_links (media_id, person_id) values ($1, $2)`, [id, personId]);
  // El vínculo con el hecho va en una fila aparte: si el hecho se borra, esa fila cae y la foto sigue en la ficha.
  if (input.eventId) await client.query(`insert into media_links (media_id, event_id) values ($1, $2)`, [id, input.eventId]);
  return { ok: true, title };
}

/** Pasa a las fichas una foto que está en una tarea. */
export async function promoteWith(client: PoolClient, treeId: string, input: PromoteInput): Promise<PromoteResult> {
  const image = (
    await client.query(`select content_type, data, link_url from research_task_images where tree_id = $1 and id = $2 for update`, [treeId, input.imageId])
  ).rows[0];
  if (!image) return { ok: false, status: 404, error: "No encontré esa foto en la tarea." };
  return savePhotoWith(client, treeId, { ...input, contentType: image.content_type, data: image.data, sourceUrl: image.link_url });
}

async function inTransaction(run: (client: PoolClient) => Promise<PromoteResult>): Promise<PromoteResult> {
  const client = await getPool().connect();
  try {
    await client.query("begin");
    const result = await run(client);
    await client.query(result.ok ? "commit" : "rollback");
    return result;
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

/** Una foto subida directo desde una ficha. */
export const saveUploadedPhoto = (treeId: string, input: NewPhoto) =>
  inTransaction(async (client) => {
    // La misma imagen enviada dos veces a la vez (doble clic): la segunda espera y ve la primera.
    await client.query(`select pg_advisory_xact_lock(hashtext(md5($1::bytea)))`, [input.data]);
    return savePhotoWith(client, treeId, input);
  });

// Dos envíos a la vez de la misma foto de tarea esperan en el "for update" y el segundo ve la copia del primero.
export const promoteTaskImage = (treeId: string, input: PromoteInput) => inTransaction((client) => promoteWith(client, treeId, input));
