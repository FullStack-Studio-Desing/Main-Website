import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/portal/session";
import {
  isGoogleCalendarConfigured,
  saveGoogleCalendarConnection,
} from "@/server/google/calendar";
import { hasServiceRole } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const STATE_COOKIE = "gcal_oauth_state";

/** GET /api/google/calendar/callback — finish Google OAuth and store tokens. */
export async function GET(request: NextRequest) {
  const origin = absoluteOrigin();
  const session = await requireAdmin();
  if (session.kind !== "ready") {
    return NextResponse.redirect(new URL("/login", origin));
  }

  const url = request.nextUrl;
  const error = url.searchParams.get("error");
  if (error) {
    return redirectWithClear(origin, "denied");
  }

  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const expected = request.cookies.get(STATE_COOKIE)?.value;
  if (!code || !state || !expected || state !== expected) {
    return redirectWithClear(origin, "invalid_state");
  }
  if (!isGoogleCalendarConfigured()) {
    return redirectWithClear(origin, "not_configured");
  }
  if (!hasServiceRole()) {
    return redirectWithClear(origin, "service_role");
  }

  try {
    await saveGoogleCalendarConnection(session.userId, code);
    return redirectWithClear(origin, null);
  } catch (err) {
    console.error("[google-calendar] callback failed", err);
    return redirectWithClear(origin, "exchange_failed");
  }
}

function redirectWithClear(origin: string, reason: string | null) {
  const path = reason
    ? `/admin/config?calendar=error&reason=${encodeURIComponent(reason)}`
    : "/admin/config?calendar=connected";
  const response = NextResponse.redirect(new URL(path, origin));
  response.cookies.set(STATE_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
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
