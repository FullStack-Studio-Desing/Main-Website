import type { NextRequest } from "next/server";
import { adminGate, fail, readBody, run, str } from "@/lib/mobile/admin-http";
import {
  deleteGoogleCalendarEventAction,
  respondToGoogleCalendarEventAction,
  updateGoogleCalendarEventAction,
} from "@/lib/portal/google-calendar-actions";
import type { GoogleEventResponse } from "@/lib/portal/google-calendar-types";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ path: string[] }> };

const RESPONSES = new Set<GoogleEventResponse>(["accepted", "declined", "tentative"]);

/**
 * Event actions from the dashboard calendar's event dialog:
 *   POST events/<id>          updateGoogleCalendarEventAction  → { ok, notice, event }
 *   POST events/<id>/rsvp     respondToGoogleCalendarEventAction { response }
 *   POST events/<id>/delete   deleteGoogleCalendarEventAction
 */
export async function POST(request: NextRequest, { params }: Ctx) {
  const who = await adminGate();
  if (who instanceof Response) return who;
  const [section, eventId, action] = (await params).path;
  if (section !== "events" || !eventId) return fail("Not found.", 404);
  const body = await readBody(request);

  if (!action) {
    return run(() =>
      updateGoogleCalendarEventAction({
        eventId,
        title: str(body.title),
        description: str(body.description),
        location: str(body.location),
        date: str(body.date),
        startTime: str(body.startTime),
        endTime: str(body.endTime),
        endDate: str(body.endDate),
        allDay: body.allDay === true,
        guests: str(body.guests),
        timeZone: str(body.timeZone),
      }),
    );
  }
  if (action === "rsvp") {
    const response = str(body.response) as GoogleEventResponse;
    if (!RESPONSES.has(response)) return fail("Pick Yes, Maybe, or No.");
    return run(() => respondToGoogleCalendarEventAction(eventId, response));
  }
  if (action === "delete") return run(() => deleteGoogleCalendarEventAction(eventId));
  return fail("Not found.", 404);
}
