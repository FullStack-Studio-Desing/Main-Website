import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/portal/session";
import { saveGoogleInsightsConnection } from "@/server/google/insights";

export const dynamic = "force-dynamic";

const STATE_COOKIE = "ginsights_oauth_state";

/** GET /api/google/insights/callback — finish OAuth and store the studio's tokens. */
export async function GET(request: NextRequest) {
  const origin = absoluteOrigin();
  const session = await requireAdmin();
  if (session.kind !== "ready") return NextResponse.redirect(new URL("/login", origin));

  const url = request.nextUrl;
  if (url.searchParams.get("error")) return done(origin, "denied");
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const expected = request.cookies.get(STATE_COOKIE)?.value;
  if (!code || !state || !expected || state !== expected) return done(origin, "invalid_state");

  try {
    await saveGoogleInsightsConnection(session.userId, code);
    return done(origin, null);
  } catch (error) {
    console.error("[google-insights] callback failed", error);
    return done(origin, "exchange_failed");
  }
}

function done(origin: string, reason: string | null) {
  const path = reason ? `/admin/config?insights=error&reason=${encodeURIComponent(reason)}` : "/admin/config?insights=connected";
  const response = NextResponse.redirect(new URL(path, origin));
  response.cookies.set(STATE_COOKIE, "", { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 0 });
  return response;
}

function absoluteOrigin() {
  return (
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
    "http://localhost:3000"
  );
}
