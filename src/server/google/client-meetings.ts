import "server-only";
import { createAdminClient, hasServiceRole } from "@/lib/supabase/admin";
import type { GoogleCalendarEvent } from "@/lib/portal/google-calendar-types";
import { isGoogleCalendarConfigured, listUpcomingGoogleEvents } from "@/server/google/calendar";

/** Client-safe view of a studio calendar event. No admin calendar links or internal notes. */
export type ClientMeeting = {
  id: string;
  title: string;
  start: string;
  end: string | null;
  allDay: boolean;
  location: string | null;
  joinUrl: string | null;
  organizerName: string | null;
  attendees: { name: string; response: GoogleCalendarEvent["attendees"][number]["response"] }[];
};

export type ClientMeetingsResult =
  | { status: "ok"; upcoming: ClientMeeting[]; past: ClientMeeting[] }
  | { status: "unavailable" };

const DAY = 86_400_000;

/**
 * Meetings on any connected studio calendar where one of the client's known
 * emails is on the invite. Matching is strict: an event with no client attendee
 * never leaves the server.
 */
export async function listClientMeetings(
  clientEmails: string[],
  opts: { pastDays?: number; futureDays?: number } = {},
): Promise<ClientMeetingsResult> {
  if (!isGoogleCalendarConfigured() || !hasServiceRole()) return { status: "unavailable" };
  const emails = new Set(clientEmails.map((email) => email.trim().toLowerCase()).filter(Boolean));
  if (emails.size === 0) return { status: "ok", upcoming: [], past: [] };

  const db = createAdminClient();
  const connections = await db.from("admin_google_calendar").select("user_id");
  if (connections.error || !connections.data?.length) return { status: "unavailable" };

  const now = Date.now();
  const timeMin = new Date(now - (opts.pastDays ?? 30) * DAY).toISOString();
  const timeMax = new Date(now + (opts.futureDays ?? 60) * DAY).toISOString();

  const results = await Promise.all(
    connections.data.map((row) =>
      listUpcomingGoogleEvents(String(row.user_id), { timeMin, timeMax, max: 250 }),
    ),
  );

  const seen = new Map<string, ClientMeeting>();
  let anyOk = false;
  for (const result of results) {
    if (!result.ok) continue;
    anyOk = true;
    for (const event of result.events) {
      if (event.status === "cancelled") continue;
      if (event.visibility === "private" || event.visibility === "confidential") continue;
      const invited = event.attendees.some(
        (person) => person.email && emails.has(person.email.toLowerCase()),
      );
      if (!invited || seen.has(event.id)) continue;
      seen.set(event.id, toClientMeeting(event));
    }
  }
  if (!anyOk) return { status: "unavailable" };

  // Google returns offsets ("-05:00") or bare dates, so compare parsed times, not strings.
  const ends = (meeting: ClientMeeting) => Date.parse(meeting.end ?? meeting.start);
  const all = [...seen.values()].sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
  return {
    status: "ok",
    upcoming: all.filter((meeting) => ends(meeting) >= now),
    past: all.filter((meeting) => ends(meeting) < now).reverse(),
  };
}

function toClientMeeting(event: GoogleCalendarEvent): ClientMeeting {
  const video = event.conference.find((entry) => entry.type === "video" && entry.uri);
  return {
    id: event.id,
    title: event.title || "Meeting with FullStack Studio",
    start: event.start,
    end: event.end,
    allDay: event.allDay,
    location: event.location,
    joinUrl: event.hangoutLink ?? video?.uri ?? null,
    organizerName: event.organizerName,
    attendees: event.attendees
      .filter((person) => !person.self || person.name)
      .map((person) => ({ name: person.name || person.email || "Guest", response: person.response })),
  };
}
