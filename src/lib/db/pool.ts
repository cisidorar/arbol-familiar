import { Pool } from "pg";
import { pgConfig, poolTuning } from "./config";

declare global {
  // eslint-disable-next-line no-var
  var __pgPool: Pool | undefined;
}

export function getPool(): Pool {
  if (!global.__pgPool) {
    const pool = new Pool({ ...pgConfig(), ...poolTuning() });
    // Si la base cierra una conexión inactiva, pg avisa por aquí; sin este aviso el error tumbaría la página.
    pool.on("error", (err) => console.error("[pg] se cerró una conexión inactiva:", err.message));
    global.__pgPool = pool;
  }
  return global.__pgPool;
}
