import { randomBytes } from "crypto";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/portal/session";
import { hasServiceRole } from "@/lib/supabase/admin";
import { buildInsightsAuthUrl, isGoogleInsightsConfigured } from "@/server/google/insights";

export const dynamic = "force-dynamic";

const STATE_COOKIE = "ginsights_oauth_state";

/** GET /api/google/insights/connect — start the studio's Google Insights OAuth. */
export async function GET() {
  const origin = absoluteOrigin();
  const session = await requireAdmin();
  if (session.kind !== "ready") return NextResponse.redirect(new URL("/login", origin));
  if (!isGoogleInsightsConfigured() || !hasServiceRole()) {
    return NextResponse.redirect(new URL("/admin/config?insights=error&reason=not_configured", origin));
  }
  const state = randomBytes(24).toString("hex");
  const response = NextResponse.redirect(buildInsightsAuthUrl(state));
  response.cookies.set(STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 600,
  });
  return response;
}

function absoluteOrigin() {
  return (
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
    "http://localhost:3000"
  );
}
