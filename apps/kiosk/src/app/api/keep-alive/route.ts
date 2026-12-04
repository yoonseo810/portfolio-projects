import { NextResponse } from "next/server";
import { db } from "@/db";
import { cronAuthorized, touchDatabase } from "@/server/keep-alive";

/**
 * Called by Vercel Cron (see vercel.json) so the free Supabase project never sits idle for the
 * 7 days that get it paused. One shared database backs every app, so this keeps them all awake.
 */
export async function GET(request: Request) {
  if (!cronAuthorized(request.headers.get("authorization"), process.env.CRON_SECRET)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!process.env.DATABASE_URL) return NextResponse.json({ error: "DATABASE_URL isn't set" }, { status: 503 });
  try {
    const result = await touchDatabase(db);
    return NextResponse.json({ ok: true, at: new Date().toISOString(), ...result }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("keep-alive failed", e);
    return NextResponse.json({ error: "Database query failed" }, { status: 500 });
  }
}
