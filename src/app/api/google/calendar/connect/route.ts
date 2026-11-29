import { randomBytes } from "crypto";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/portal/session";
import {
  buildGoogleAuthUrl,
  isGoogleCalendarConfigured,
} from "@/server/google/calendar";
import { hasServiceRole } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const STATE_COOKIE = "gcal_oauth_state";

/** GET /api/google/calendar/connect — start Google OAuth for the signed-in admin. */
export async function GET() {
  const session = await requireAdmin();
  if (session.kind !== "ready") {
    return NextResponse.redirect(new URL("/login", absoluteOrigin()));
  }
  if (!isGoogleCalendarConfigured()) {
    return NextResponse.redirect(
      new URL("/admin/config?calendar=error&reason=not_configured", absoluteOrigin()),
    );
  }
  if (!hasServiceRole()) {
    return NextResponse.redirect(
      new URL("/admin/config?calendar=error&reason=service_role", absoluteOrigin()),
    );
  }

  const state = randomBytes(24).toString("hex");
  const response = NextResponse.redirect(buildGoogleAuthUrl(state));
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
