// Usuarios, invitaciones y accesos. No depende de Next (lo usa también el
// script scripts/usuarios.ts), solo de la base.

import { nameSearchPatterns } from "@/lib/name-search";
import { getPool } from "../db/pool";
import { hashPassword, verifyPassword } from "../auth/password";
import { hashToken, newToken } from "../auth/tokens";
import type { Role } from "../auth/roles";

const MAX_FAILED_LOGINS = 8;
const LOCK_MINUTES = 15;
const INVITE_DAYS = 7;
const RESET_HOURS = 48;

// Hash de relleno: cuando el correo no existe igual se calcula un hash, para
// que la respuesta tarde lo mismo y no delate qué correos tienen cuenta.
let dummyHash: Promise<string> | null = null;

/**
 * ¿Está lista la base para entrar? Sirve para que la pantalla de entrada
 * explique qué falta en vez de fallar: recién instalado el login no existen
 * las tablas de usuarios (falta la migración) o no hay ningún usuario todavía.
 */
export async function getSetupState(): Promise<"needs-migration" | "needs-admin" | "ready"> {
  const pool = getPool();
  const { rows } = await pool.query(`select to_regclass('public.users') as users`);
  if (!rows[0].users) return "needs-migration";
  const { rows: someone } = await pool.query(`select 1 from users limit 1`);
  return someone.length ? "ready" : "needs-admin";
}

export type LoginResult =
  | { ok: true; userId: string }
  | { ok: false; reason: "invalid" | "locked"; userId?: string };

export async function attemptLogin(email: string, password: string): Promise<LoginResult> {
  const pool = getPool();
  const { rows } = await pool.query(
    `select id, password_hash, locked_until > now() as locked from users where lower(email) = $1`,
    [email],
  );
  const user = rows[0];
  if (!user) {
    dummyHash ??= hashPassword("relleno-sin-uso");
    await verifyPassword(password, await dummyHash);
    return { ok: false, reason: "invalid" };
  }
  // Se verifica la contraseña aunque la cuenta esté bloqueada: así la respuesta tarda lo mismo
  // y no delata qué cuentas existen ni cuáles están bloqueadas.
  const valid = await verifyPassword(password, user.password_hash);
  if (user.locked) return { ok: false, reason: "locked", userId: user.id };

  if (!valid) {
    // Si un bloqueo anterior ya venció, el conteo parte de nuevo (antes, un solo error volvía a bloquear).
    await pool.query(
      `update users set
         failed_logins = case when locked_until <= now() then 1 else failed_logins + 1 end,
         locked_until = case
           when (case when locked_until <= now() then 1 else failed_logins + 1 end) >= $2 then now() + make_interval(mins => $3)
           when locked_until <= now() then null
           else locked_until end
       where id = $1`,
      [user.id, MAX_FAILED_LOGINS, LOCK_MINUTES],
    );
    return { ok: false, reason: "invalid", userId: user.id };
  }

  await pool.query(`update users set failed_logins = 0, locked_until = null where id = $1`, [user.id]);
  return { ok: true, userId: user.id };
}

/** Crea el usuario (o le cambia la contraseña si ya existe) y le da el rol en el árbol. */
export async function upsertUserWithRole(opts: {
  treeId: string;
  email: string;
  name: string;
  password: string;
  role: Role;
}): Promise<string> {
  const pool = getPool();
  const passwordHash = await hashPassword(opts.password);
  const { rows } = await pool.query(
    `insert into users (email, name, password_hash) values ($1, $2, $3)
     on conflict (lower(email)) do update set
       name = excluded.name, password_hash = excluded.password_hash, failed_logins = 0, locked_until = null
     returning id`,
    [opts.email, opts.name, passwordHash],
  );
  const userId = rows[0].id as string;
  await pool.query(
    `insert into tree_members (tree_id, user_id, role) values ($1, $2, $3)
     on conflict (tree_id, user_id) do update set role = excluded.role`,
    [opts.treeId, userId, opts.role],
  );
  return userId;
}

export type Member = { id: string; name: string; email: string; role: Role; since: string; personId: string | null; personName: string | null };

export async function listMembers(treeId: string): Promise<Member[]> {
  const { rows } = await getPool().query(
    `select u.id, u.name, u.email, m.role, to_char(m.invited_at, 'YYYY-MM-DD') as since,
            u.person_id as "personId", pn.display_name as "personName"
     from tree_members m join users u on u.id = m.user_id
     left join person_names pn on pn.person_id = u.person_id and pn.is_primary
     where m.tree_id = $1
     order by m.invited_at`,
    [treeId],
  );
  return rows as Member[];
}

export type InvitationStatus = "aceptada" | "anulada" | "vencida" | "no_enviada" | "abierta" | "enviada" | "creada";

export type InvitationRowData = {
  id: string;
  kind: "invite" | "reset";
  email: string;
  role: Role;
  created: string;
  expires: string;
  personName: string | null;
  invitedBy: string | null;
  status: InvitationStatus;
  sendError: string | null;
};

/**
 * Invitaciones y enlaces de contraseña: los vigentes y, de los cerrados (aceptados,
 * anulados o vencidos), los de los últimos 60 días. El estado sale de las fechas.
 */
export async function listInvitations(treeId: string): Promise<InvitationRowData[]> {
  const { rows } = await getPool().query(
    `select i.id, i.kind, i.email, i.role,
            to_char(i.created_at at time zone 'America/Santiago', 'YYYY-MM-DD') as created,
            to_char(i.expires_at at time zone 'America/Santiago', 'YYYY-MM-DD') as expires,
            pn.display_name as "personName", u.name as "invitedBy", i.send_error as "sendError",
            case
              when i.used_at is not null then 'aceptada'
              when i.revoked_at is not null then 'anulada'
              when i.expires_at <= now() then 'vencida'
              when i.send_error is not null then 'no_enviada'
              when i.opened_at is not null then 'abierta'
              when i.sent_at is not null then 'enviada'
              else 'creada'
            end as status
     from invitations i
     left join person_names pn on pn.person_id = i.person_id and pn.is_primary
     left join users u on u.id = i.invited_by
     where i.tree_id = $1
       and (i.used_at is null and i.revoked_at is null and i.expires_at > now()
            or i.created_at > now() - interval '60 days')
     order by i.created_at desc`,
    [treeId],
  );
  return rows as InvitationRowData[];
}

export type InviteResult = { ok: true; id: string; token: string } | { ok: false; error: string };

/** Invita a un correo nuevo. Devuelve el token: el enlace se muestra una sola vez. */
export async function createInvitation(opts: {
  treeId: string;
  email: string;
  role: Role;
  invitedBy: string | null;
  /** Persona del árbol que será esta cuenta (opcional). */
  personId?: string | null;
}): Promise<InviteResult> {
  const pool = getPool();
  const { rows: members } = await pool.query(
    `select 1 from tree_members m join users u on u.id = m.user_id
     where m.tree_id = $1 and lower(u.email) = $2`,
    [opts.treeId, opts.email],
  );
  if (members.length) return { ok: false, error: "Esa persona ya tiene acceso." };

  // Una invitación vigente por correo: la anterior deja de servir (queda anulada en el historial).
  await pool.query(
    `update invitations set revoked_at = now()
     where tree_id = $1 and email = $2 and kind = 'invite' and used_at is null and revoked_at is null`,
    [opts.treeId, opts.email],
  );
  const token = newToken();
  const { rows } = await pool.query(
    `insert into invitations (tree_id, kind, email, role, token_hash, invited_by, expires_at, person_id)
     values ($1, 'invite', $2, $3, $4, $5, now() + make_interval(days => $6), $7) returning id`,
    [opts.treeId, opts.email, opts.role, hashToken(token), opts.invitedBy, INVITE_DAYS, opts.personId ?? null],
  );
  return { ok: true, id: rows[0].id, token };
}

/** Quien tiene cuenta con este correo y acceso a este árbol, o null. Para la recuperación de contraseña. */
export async function findMemberByEmail(treeId: string, email: string): Promise<{ id: string; name: string; email: string } | null> {
  const { rows } = await getPool().query(
    `select u.id, u.name, u.email from users u join tree_members m on m.user_id = u.id
     where m.tree_id = $1 and lower(u.email) = $2`,
    [treeId, email],
  );
  return rows[0] ?? null;
}

/** Enlace para que alguien que ya tiene cuenta ponga una contraseña nueva. */
export async function createPasswordReset(opts: {
  treeId: string;
  userId: string;
  invitedBy: string | null;
}): Promise<InviteResult> {
  const pool = getPool();
  const { rows } = await pool.query(
    `select u.email, m.role from tree_members m join users u on u.id = m.user_id
     where m.tree_id = $1 and u.id = $2`,
    [opts.treeId, opts.userId],
  );
  if (!rows[0]) return { ok: false, error: "Esa persona ya no tiene acceso." };
  await pool.query(
    `update invitations set revoked_at = now()
     where tree_id = $1 and email = $2 and kind = 'reset' and used_at is null and revoked_at is null`,
    [opts.treeId, rows[0].email],
  );
  const token = newToken();
  const { rows: created } = await pool.query(
    `insert into invitations (tree_id, kind, email, role, token_hash, invited_by, expires_at)
     values ($1, 'reset', $2, $3, $4, $5, now() + make_interval(hours => $6)) returning id`,
    [opts.treeId, rows[0].email, rows[0].role, hashToken(token), opts.invitedBy, RESET_HOURS],
  );
  return { ok: true, id: created[0].id, token };
}

export type InvitationInfo = { kind: "invite" | "reset"; email: string; role: Role; userName: string | null; personName: string | null };

/** Lo que muestra la página del enlace, o null si el enlace no existe, venció o ya se usó. */
export async function getInvitation(token: string): Promise<InvitationInfo | null> {
  const { rows } = await getPool().query(
    `select i.kind, i.email, i.role, u.name as user_name,
            (select display_name from person_names where person_id = i.person_id and is_primary) as person_name
     from invitations i
     left join users u on lower(u.email) = i.email
     where i.token_hash = $1 and i.used_at is null and i.revoked_at is null and i.expires_at > now()`,
    [hashToken(token)],
  );
  const r = rows[0];
  return r ? { kind: r.kind, email: r.email, role: r.role, userName: r.user_name, personName: r.person_name } : null;
}

export type AcceptResult = { ok: true; userId: string; kind: "invite" | "reset"; email: string } | { ok: false; error: string };

/** Usa el enlace: crea la cuenta (invitación) o cambia la contraseña (reset). Una sola vez. */
export async function acceptInvitation(token: string, name: string, password: string): Promise<AcceptResult> {
  const passwordHash = await hashPassword(password);
  const client = await getPool().connect();
  try {
    await client.query("begin");
    // "for update": dos pestañas con el mismo enlace no pueden usarlo a la vez.
    const { rows } = await client.query(
      `select id, tree_id, kind, email, role, person_id from invitations
       where token_hash = $1 and used_at is null and revoked_at is null and expires_at > now()
       for update`,
      [hashToken(token)],
    );
    const inv = rows[0];
    if (!inv) {
      await client.query("rollback");
      return { ok: false, error: "Este enlace ya no sirve: venció o ya se usó. Pide uno nuevo." };
    }

    // El nombre de la cuenta es el de la persona del árbol a la que apunta la invitación.
    let accountName = name;
    if (inv.kind === "invite" && inv.person_id) {
      const { rows: pn } = await client.query(`select display_name from person_names where person_id = $1 and is_primary`, [inv.person_id]);
      if (pn[0]?.display_name) accountName = pn[0].display_name;
    }

    let userId: string;
    if (inv.kind === "reset") {
      const res = await client.query(
        `update users set password_hash = $2, failed_logins = 0, locked_until = null
         where lower(email) = $1 returning id`,
        [inv.email, passwordHash],
      );
      if (!res.rows[0]) {
        await client.query("rollback");
        return { ok: false, error: "Esa cuenta ya no existe." };
      }
      userId = res.rows[0].id;
      // Contraseña nueva: se cierran las sesiones que estuvieran abiertas.
      await client.query(`delete from sessions where user_id = $1`, [userId]);
    } else {
      const res = await client.query(
        `insert into users (email, name, password_hash) values ($1, $2, $3)
         on conflict (lower(email)) do update set name = excluded.name, password_hash = excluded.password_hash
         returning id`,
        [inv.email, accountName, passwordHash],
      );
      userId = res.rows[0].id;
      // Si el correo ya tenía cuenta, su contraseña acaba de cambiar: se cierran sus sesiones abiertas.
      await client.query(`delete from sessions where user_id = $1`, [userId]);
      await client.query(
        `insert into tree_members (tree_id, user_id, role) values ($1, $2, $3)
         on conflict (tree_id, user_id) do update set role = excluded.role`,
        [inv.tree_id, userId, inv.role],
      );
      // La invitación ya decía quién es: queda vinculada (sin pisar un vínculo que ya tuviera).
      if (inv.person_id) {
        await client.query(`update users set person_id = $2 where id = $1 and person_id is null`, [userId, inv.person_id]);
      }
    }
    await client.query(`update invitations set used_at = now() where id = $1`, [inv.id]);
    await client.query("commit");
    return { ok: true, userId, kind: inv.kind, email: inv.email };
  } catch (err) {
    await client.query("rollback");
    throw err;
  } finally {
    client.release();
  }
}

export async function revokeInvitation(treeId: string, invitationId: string): Promise<void> {
  if (!UUID_RE.test(invitationId)) return;
  await getPool().query(
    `update invitations set revoked_at = now() where tree_id = $1 and id = $2 and used_at is null and revoked_at is null`,
    [treeId, invitationId],
  );
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Anota si el correo salió (error = null) o por qué no. */
export async function markInvitationSent(invitationId: string, error: string | null): Promise<void> {
  await getPool().query(
    `update invitations set sent_at = case when $2::text is null then now() else sent_at end, send_error = $2 where id = $1`,
    [invitationId, error],
  );
}

/** La persona abrió el enlace (solo se anota la primera vez). */
export async function markInvitationOpened(token: string): Promise<void> {
  await getPool().query(
    `update invitations set opened_at = now()
     where token_hash = $1 and opened_at is null and used_at is null and revoked_at is null`,
    [hashToken(token)],
  );
}

export type RenewResult =
  | { ok: true; id: string; token: string; kind: "invite" | "reset"; email: string; personName: string | null; userName: string | null }
  | { ok: false; error: string };

/**
 * Reenviar: la misma invitación (o enlace de contraseña) con un enlace nuevo y un plazo
 * nuevo. El enlace anterior deja de servir. No sirve para una ya aceptada ni anulada.
 */
export async function renewInvitation(treeId: string, invitationId: string): Promise<RenewResult> {
  if (!UUID_RE.test(invitationId)) return { ok: false, error: "No encontré esa invitación." };
  const token = newToken();
  const { rows } = await getPool().query(
    `update invitations i set
       token_hash = $3,
       expires_at = case when i.kind = 'reset' then now() + make_interval(hours => $4) else now() + make_interval(days => $5) end,
       sent_at = null, send_error = null, opened_at = null
     where i.tree_id = $1 and i.id = $2 and i.used_at is null and i.revoked_at is null
     returning i.id, i.kind, i.email,
       (select display_name from person_names where person_id = i.person_id and is_primary) as "personName",
       (select name from users where lower(email) = i.email) as "userName"`,
    [treeId, invitationId, hashToken(token), RESET_HOURS, INVITE_DAYS],
  );
  const r = rows[0];
  if (!r) return { ok: false, error: "Esa invitación ya se aceptó o se anuló. Crea una nueva." };
  return { ok: true, id: r.id, token, kind: r.kind, email: r.email, personName: r.personName, userName: r.userName };
}

export const INVITE_VALID_DAYS = INVITE_DAYS;
export const RESET_VALID_HOURS = RESET_HOURS;

async function adminCount(treeId: string): Promise<number> {
  const { rows } = await getPool().query(
    `select count(*)::int as n from tree_members where tree_id = $1 and role = 'admin'`,
    [treeId],
  );
  return rows[0].n;
}

/** Cambia el rol. El árbol nunca se queda sin administrador. */
export async function setMemberRole(treeId: string, userId: string, role: Role): Promise<string | null> {
  const pool = getPool();
  const { rows } = await pool.query(`select role from tree_members where tree_id = $1 and user_id = $2`, [
    treeId,
    userId,
  ]);
  if (!rows[0]) return "Esa persona ya no tiene acceso.";
  if (rows[0].role === "admin" && role !== "admin" && (await adminCount(treeId)) <= 1) {
    return "Tiene que quedar al menos un administrador.";
  }
  await pool.query(`update tree_members set role = $3 where tree_id = $1 and user_id = $2`, [treeId, userId, role]);
  return null;
}

/** Quita el acceso al árbol y cierra sus sesiones. La cuenta y el historial quedan. */
export async function removeMember(treeId: string, userId: string): Promise<string | null> {
  const pool = getPool();
  const { rows } = await pool.query(`select role from tree_members where tree_id = $1 and user_id = $2`, [
    treeId,
    userId,
  ]);
  if (!rows[0]) return null;
  if (rows[0].role === "admin" && (await adminCount(treeId)) <= 1) {
    return "Tiene que quedar al menos un administrador.";
  }
  await pool.query(`delete from tree_members where tree_id = $1 and user_id = $2`, [treeId, userId]);
  await pool.query(`delete from sessions where user_id = $1`, [userId]);
  return null;
}

export type ChangeRow = {
  id: string;
  when: string;
  userName: string;
  personId: string | null;
  personName: string | null;
  entity: "person" | "event";
  action: "create" | "update" | "delete";
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
};

export async function listChanges(treeId: string, limit = 100): Promise<ChangeRow[]> {
  const { rows } = await getPool().query(
    `select id::text, to_char(created_at at time zone 'America/Santiago', 'YYYY-MM-DD HH24:MI') as "when",
            user_name as "userName", person_id as "personId", person_name as "personName",
            entity, action, before, after
     from change_log
     where tree_id = $1
     order by created_at desc, id desc
     limit $2`,
    [treeId, limit],
  );
  return rows as ChangeRow[];
}

/** La persona del árbol con la que está vinculado el usuario (o null). */
export async function getLinkedPersonId(userId: string): Promise<string | null> {
  try {
    const { rows } = await getPool().query(`select person_id from users where id = $1`, [userId]);
    return rows[0]?.person_id ?? null;
  } catch (err) {
    // La columna llega con la migración 0003: sin ella nadie está vinculado todavía.
    if ((err as { code?: string }).code === "42703") return null;
    throw err;
  }
}

export type PersonMatch = { id: string; displayName: string; birth: string | null };

/** Personas del árbol cuyo nombre contiene el texto (sin tildes ni mayúsculas). */
export async function findPersonsByName(treeId: string, text: string): Promise<PersonMatch[]> {
  const patterns = nameSearchPatterns(text);
  if (!patterns.length) return [];
  const { rows } = await getPool().query(
    `select p.id, n.display_name,
            (select to_char(date_from, 'YYYY') from events e where e.person_id = p.id and e.event_type = 'BIRT'
             order by e.date_from nulls last, e.id limit 1) as birth
     from persons p join person_names n on n.person_id = p.id and n.is_primary
     where p.tree_id = $1 and n.search_key like all($2::text[])
     order by n.display_name limit 20`,
    [treeId, patterns],
  );
  return rows.map((r) => ({ id: r.id, displayName: r.display_name, birth: r.birth }));
}

/** Vincula (o desvincula con null) a un usuario con una persona del árbol. */
export async function linkUserToPerson(userId: string, personId: string | null): Promise<void> {
  await getPool().query(`update users set person_id = $2 where id = $1`, [userId, personId]);
}
