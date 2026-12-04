import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { describe, expect, it } from "vitest";
import * as schema from "@/db/schema";
import { cronAuthorized, touchDatabase } from "@/server/keep-alive";

describe("cronAuthorized", () => {
  it("lets anyone in when no CRON_SECRET is set", () => {
    expect(cronAuthorized(null, undefined)).toBe(true);
    expect(cronAuthorized(null, "")).toBe(true);
  });
  it("requires the bearer token once CRON_SECRET is set", () => {
    expect(cronAuthorized("Bearer s3cret-value-1234", "s3cret-value-1234")).toBe(true);
    expect(cronAuthorized(null, "s3cret-value-1234")).toBe(false);
    expect(cronAuthorized("Bearer wrong", "s3cret-value-1234")).toBe(false);
    expect(cronAuthorized("s3cret-value-1234", "s3cret-value-1234")).toBe(false);
  });
});

describe("touchDatabase", () => {
  it("reads a real app table", async () => {
    const pg = new PGlite();
    const migration = readFileSync(join(__dirname, "../../drizzle/0000_init.sql"), "utf8");
    for (const sql of migration.split("--> statement-breakpoint")) await pg.exec(sql);
    expect(await touchDatabase(drizzle(pg, { schema }))).toEqual({ checkins: 0 });
  });
});

describe("vercel.json", () => {
  it("schedules the route under the /kiosk basePath, at most daily per job (Hobby limit)", () => {
    const config = JSON.parse(readFileSync(join(__dirname, "../../vercel.json"), "utf8"));
    expect(config.crons.length).toBeGreaterThan(0);
    for (const job of config.crons) {
      expect(job.path).toBe("/kiosk/api/keep-alive");
      expect(job.schedule).toMatch(/^\d+ \d+ \* \* \*$/);
    }
  });
});
