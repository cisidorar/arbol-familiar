import { describe, expect, it } from "vitest";
import { pgConfig, poolTuning } from "../db/config";

describe("poolTuning", () => {
  it("en local y en los scripts no cambia nada", () => {
    expect(poolTuning({})).toEqual({});
    expect(poolTuning({ NODE_ENV: "production" })).toEqual({});
  });
  it("en Vercel mantiene pocas conexiones abiertas más tiempo", () => {
    const t = poolTuning({ VERCEL: "1" });
    expect(t.max).toBeLessThanOrEqual(5);
    expect(t.idleTimeoutMillis).toBeGreaterThan(10_000);
    expect(t.keepAlive).toBe(true);
  });
});

describe("pgConfig", () => {
  it("en la nube va con SSL y sin verificar la cadena; en local, sin SSL", () => {
    expect(pgConfig("postgresql://u:p@aws-1-sa-east-1.pooler.supabase.com:5432/postgres").ssl).toEqual({ rejectUnauthorized: false });
    expect(pgConfig("postgresql://u:p@localhost:5432/db").ssl).toBeUndefined();
  });
});
