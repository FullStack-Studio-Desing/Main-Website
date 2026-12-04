import { NextRequest, NextResponse } from "next/server";
import { hasServiceRole } from "@/lib/supabase/admin";
import { syncAllProjectInsights } from "@/server/insights/sync";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/** Nightly: refresh every project's Search Console, GA4, and ads snapshot. */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET?.trim();
  // Without a secret the route is open, which is only acceptable outside production.
  if (!secret && process.env.VERCEL_ENV === "production") {
    return NextResponse.json({ error: "CRON_SECRET is not set." }, { status: 401 });
  }
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (!hasServiceRole()) return NextResponse.json({ error: "Service role not configured." }, { status: 503 });
  try {
    return NextResponse.json(await syncAllProjectInsights());
  } catch (error) {
    console.error("[cron/insights-sync] failed", error);
    return NextResponse.json({ error: "Sync failed." }, { status: 500 });
  }
}
