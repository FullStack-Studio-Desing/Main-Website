"use server";

import { revalidatePath } from "next/cache";
import { isSchemaError } from "@/lib/portal/errors";
import { requireAdmin } from "@/lib/portal/session";
import type { ActionState } from "@/lib/portal/types";
import type { GoogleEventResponse } from "@/lib/portal/google-calendar-types";
import type { GoogleCalendarEvent } from "@/lib/portal/google-calendar-types";
import {
  createGoogleMeetEvent,
  deleteGoogleCalendarEvent,
  disconnectGoogleCalendar,
  respondToGoogleCalendarEvent,
  updateGoogleCalendarEvent,
} from "@/server/google/calendar";
import { hasServiceRole } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export type GoogleCalendarMutationState = ActionState & {
  event?: GoogleCalendarEvent;
};

async function adminReady(): Promise<{ userId: string } | { error: string }> {
  if (!isSupabaseConfigured()) return { error: "Supabase is not connected yet." };
  const session = await requireAdmin();
  if (session.kind !== "ready") {
    if (session.kind === "schema") return { error: "Run the portal SQL migration, then try again." };
    if (session.kind === "needs-promotion") return { error: "This account is not an admin yet." };
    return { error: "The portal is not ready yet." };
  }
  if (!hasServiceRole()) {
    return { error: "Google Calendar needs SUPABASE_SERVICE_ROLE_KEY on the server." };
  }
  return { userId: session.userId };
}

function revalidateCalendarPaths() {
  revalidatePath("/admin");
  revalidatePath("/admin/config");
}

export async function disconnectGoogleCalendarAction(): Promise<ActionState> {
  const gate = await adminReady();
  if ("error" in gate) return { error: gate.error };

  try {
    const result = await disconnectGoogleCalendar(gate.userId);
    revalidateCalendarPaths();
    if (result.error) return { error: result.error };
    return { notice: result.notice ?? "Google Calendar disconnected." };
  } catch (error) {
    console.error("[google-calendar] disconnect action failed", error);
    if (error && typeof error === "object" && "code" in error && isSchemaError(error as { code?: string })) {
      return { error: "Run the Google Calendar SQL migration, then try again." };
    }
    return { error: "Could not disconnect Google Calendar." };
  }
}

export async function respondToGoogleCalendarEventAction(
  eventId: string,
  response: GoogleEventResponse,
): Promise<ActionState> {
  const gate = await adminReady();
  if ("error" in gate) return { error: gate.error };

  try {
    const result = await respondToGoogleCalendarEvent(gate.userId, eventId, response);
    revalidateCalendarPaths();
    if ("error" in result) return { error: result.error };
    return { notice: result.notice };
  } catch (error) {
    console.error("[google-calendar] RSVP action failed", error);
    return { error: "Could not update your response on Google Calendar." };
  }
}

export async function updateGoogleCalendarEventAction(input: {
  eventId: string;
  title: string;
  description?: string;
  location?: string;
  date: string;
  startTime?: string;
  endTime?: string;
  endDate?: string;
  allDay: boolean;
  guests: string;
  timeZone: string;
}): Promise<GoogleCalendarMutationState> {
  const gate = await adminReady();
  if ("error" in gate) return { error: gate.error };

  const date = input.date.trim();
  if (!date) return { error: "Pick a date." };

  let start: string;
  let end: string;
  if (input.allDay) {
    const endDate = (input.endDate?.trim() || date).slice(0, 10);
    // Google all-day end is exclusive.
    const exclusiveEnd = shiftDateString(endDate, 1);
    start = date.slice(0, 10);
    end = exclusiveEnd;
    if (end <= start) return { error: "End date must be on or after the start date." };
  } else {
    const startTime = (input.startTime ?? "").trim();
    const endTime = (input.endTime ?? "").trim();
    if (!startTime || !endTime) return { error: "Pick a start and end time." };
    start = `${date}T${startTime}:00`;
    end = `${date}T${endTime}:00`;
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(start) || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(end)) {
      return { error: "Those dates could not be read." };
    }
    if (end <= start) return { error: "End time must be after the start time." };
  }

  const attendeeEmails = input.guests
    .split(/[\n,;]+/)
    .map((email) => email.trim())
    .filter(Boolean);

  try {
    const result = await updateGoogleCalendarEvent(gate.userId, input.eventId, {
      title: input.title,
      description: input.description,
      location: input.location,
      start,
      end,
      timeZone: input.timeZone.trim() || "UTC",
      allDay: input.allDay,
      attendeeEmails,
    });
    revalidateCalendarPaths();
    if ("error" in result) return { error: result.error };
    return { notice: result.notice, event: result.event };
  } catch (error) {
    console.error("[google-calendar] update event action failed", error);
    return { error: "Could not update the event." };
  }
}

export async function deleteGoogleCalendarEventAction(
  eventId: string,
): Promise<ActionState> {
  const gate = await adminReady();
  if ("error" in gate) return { error: gate.error };

  try {
    const result = await deleteGoogleCalendarEvent(gate.userId, eventId);
    revalidateCalendarPaths();
    if ("error" in result) return { error: result.error };
    return { notice: result.notice };
  } catch (error) {
    console.error("[google-calendar] delete event action failed", error);
    return { error: "Could not delete the event." };
  }
}

function shiftDateString(date: string, days: number) {
  const [year, month, day] = date.split("-").map(Number);
  const next = new Date(Date.UTC(year, month - 1, day + days));
  return next.toISOString().slice(0, 10);
}

export async function createGoogleMeetEventAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const gate = await adminReady();
  if ("error" in gate) return { error: gate.error };

  const title = String(formData.get("title") ?? "");
  const description = String(formData.get("description") ?? "");
  const date = String(formData.get("date") ?? "").trim();
  const startTime = String(formData.get("start_time") ?? "").trim();
  const endTime = String(formData.get("end_time") ?? "").trim();
  const guestsRaw = String(formData.get("guests") ?? "");
  const withMeet = formData.get("with_meet") === "on";
  const timeZone =
    String(formData.get("time_zone") ?? "").trim() ||
    process.env.TZ ||
    "America/Argentina/Buenos_Aires";

  if (!date || !startTime || !endTime) {
    return { error: "Pick a date, start time, and end time." };
  }

  // Send wall-clock times with the user's timezone so Google places the event correctly.
  const startLocal = `${date}T${startTime}:00`;
  const endLocal = `${date}T${endTime}:00`;
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(startLocal) || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(endLocal)) {
    return { error: "Those dates could not be read." };
  }
  if (endLocal <= startLocal) {
    return { error: "End time must be after the start time." };
  }

  const attendeeEmails = guestsRaw
    .split(/[\n,;]+/)
    .map((email) => email.trim())
    .filter(Boolean);

  try {
    const result = await createGoogleMeetEvent(gate.userId, {
      title,
      description,
      start: startLocal,
      end: endLocal,
      timeZone,
      attendeeEmails,
      withMeet,
    });
    revalidateCalendarPaths();
    if ("error" in result) return { error: result.error };
    return { notice: result.notice };
  } catch (error) {
    console.error("[google-calendar] create meeting action failed", error);
    return { error: "Could not create the meeting." };
  }
}
