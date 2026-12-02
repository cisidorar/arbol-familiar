import type { PoolConfig } from "pg";

/**
 * Configuración de conexión a Postgres. En local (localhost) va sin SSL; en
 * Supabase y otros servicios en la nube exige SSL. El certificado de Supabase
 * no está en el almacén de confianza de Node, por eso no se verifica la cadena
 * (la conexión sigue cifrada).
 */
export function pgConfig(url: string | undefined = process.env.DATABASE_URL): PoolConfig {
  const local = !url || /\/\/(?:[^@/]*@)?(localhost|127\.0\.0\.1|\[::1\])(:|\/|$)/.test(url);
  if (local) return { connectionString: url };
  // sslmode en la URL haría que pg verifique el certificado: lo quitamos y fijamos ssl aquí.
  const connectionString = url.replace(/([?&])sslmode=[^&]*&?/, "$1").replace(/[?&]$/, "");
  return { connectionString, ssl: { rejectUnauthorized: false } };
}

/**
 * Ajuste del grupo de conexiones del sitio publicado (Vercel). Abrir una conexión nueva a Supabase cuesta cerca de
 * 500 ms, y por defecto el grupo cierra las inactivas a los 10 s: casi cada página que alguien lee después de unos
 * segundos las abría de nuevo. Aquí se mantienen abiertas un minuto. Con pocas a la vez: cada copia del sitio tiene
 * su propio grupo y Supabase limita el total. En local y en los scripts no cambia nada.
 */
export function poolTuning(env: Record<string, string | undefined> = process.env): PoolConfig {
  if (env.VERCEL !== "1") return {};
  return { max: 5, idleTimeoutMillis: 60_000, keepAlive: true, connectionTimeoutMillis: 10_000 };
}
