import { kioskCheckins } from "@/db/schema";
import type { DB } from "./checkins";

/**
 * Vercel Cron sends `Authorization: Bearer $CRON_SECRET` when that env var is set. Without it the
 * route stays open: it only counts rows, so a stranger calling it costs nothing and also keeps the
 * database awake.
 */
export function cronAuthorized(authorization: string | null, secret: string | undefined): boolean {
  return !secret || authorization === `Bearer ${secret}`;
}

/** A small real read against an app table, so Supabase sees user activity on the project. */
export async function touchDatabase(db: DB): Promise<{ checkins: number }> {
  return { checkins: await db.$count(kioskCheckins) };
}
