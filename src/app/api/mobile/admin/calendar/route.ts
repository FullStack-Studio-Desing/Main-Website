import type { NextRequest } from "next/server";
import { adminGate, json, readBody, run, str, toFormData } from "@/lib/mobile/admin-http";
import { calendarListRange, CALENDAR_TIME_ZONE } from "@/lib/portal/calendar-grid";
import { createGoogleMeetEventAction } from "@/lib/portal/google-calendar-actions";
import type { CalendarCardState } from "@/lib/portal/google-calendar-types";
import { isGoogleCalendarConfigured, listUpcomingGoogleEvents } from "@/server/google/calendar";

export const dynamic = "force-dynamic";

const MAX_SPAN_MS = 70 * 86_400_000;

function parseIso(value: string | null) {
  if (!value) return null;
  const time = Date.parse(value);
  return Number.isNaN(time) ? null : new Date(time).toISOString();
}

/**
 * GET /api/mobile/admin/calendar?timeMin=<iso>&timeMax=<iso> — the dashboard calendar card's
 * events (listUpcomingGoogleEvents). Without a range it returns the Agenda view's next 45 days.
 * The state mirrors CalendarCardState so the app shows the same not-connected / setup copy.
 */
export async function GET(request: NextRequest) {
  const who = await adminGate();
  if (who instanceof Response) return who;

  const search = request.nextUrl.searchParams;
  const fallback = calendarListRange(45);
  let timeMin = parseIso(search.get("timeMin")) ?? fallback.timeMin;
  let timeMax = parseIso(search.get("timeMax")) ?? fallback.timeMax;
  if (timeMax <= timeMin || Date.parse(timeMax) - Date.parse(timeMin) > MAX_SPAN_MS) {
    timeMin = fallback.timeMin;
    timeMax = fallback.timeMax;
  }

  const base = { timeMin, timeMax, timeZone: CALENDAR_TIME_ZONE, connectUrl: "/api/google/calendar/connect", configUrl: "/admin/config" };
  let state: CalendarCardState;
  if (!isGoogleCalendarConfigured()) state = { status: "not_configured" };
  else {
    const result = await listUpcomingGoogleEvents(who.userId, { timeMin, timeMax, max: 150 });
    if (result.ok) state = { status: "connected", googleEmail: result.connection.googleEmail, events: result.events };
    else if (result.reason === "error") state = { status: "error", message: result.message };
    else state = { status: result.reason };
  }
  return json({ ...base, ...state });
}

/**
 * POST /api/mobile/admin/calendar — "New meeting" (createGoogleMeetEventAction).
 * Body: { title, description?, date: YYYY-MM-DD, startTime: HH:MM, endTime: HH:MM, guests?, withMeet, timeZone }
 */
export async function POST(request: NextRequest) {
  const who = await adminGate();
  if (who instanceof Response) return who;
  const body = await readBody(request);
  return run(() =>
    createGoogleMeetEventAction(
      null,
      toFormData({
        title: str(body.title),
        description: str(body.description),
        date: str(body.date),
        start_time: str(body.startTime),
        end_time: str(body.endTime),
        guests: str(body.guests),
        with_meet: body.withMeet !== false,
        time_zone: str(body.timeZone),
      }),
    ),
  );
}
