"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSchemaError } from "@/lib/portal/errors";
import { requireAdmin, requireClient } from "@/lib/portal/session";
import { ticketRateLimit } from "@/lib/portal/ticket-rate-limit";
import type { ActionState } from "@/lib/portal/types";
import { isUuid } from "@/lib/portal/validators";
import { createGoogleMeetEvent } from "@/server/google/calendar";
import {
  notifyClientMeetingDecision,
  notifyStudioMeetingRequest,
} from "@/server/billing/ticket-mail";

const MIGRATION_ERROR = "Meeting requests are not switched on yet. Use Book a call for now.";
const DURATIONS = [15, 30, 45, 60, 90];
const MAX_SLOTS = 5;
const MIN_LEAD_MS = 60 * 60 * 1000;

function dbError(error: { code?: string; message?: string }, fallback: string): ActionState {
  console.error("[meeting-requests]", error.code, error.message);
  if (isSchemaError(error)) return { error: MIGRATION_ERROR };
  return { error: fallback };
}

function revalidateMeetings() {
  revalidatePath("/portal/meetings");
  revalidatePath("/portal");
  revalidatePath("/admin");
}

/** Client: propose up to five start times for a meeting. */
export async function requestMeeting(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireClient();
  if (session.kind !== "ready" || !session.profile.client_id) {
    return { error: "This login is not linked to a company yet." };
  }
  if (!ticketRateLimit(`meeting:${session.userId}`, 10, 60 * 60 * 1000)) {
    return { error: "Too many requests recently. Try again in a little while." };
  }

  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const duration = Number(formData.get("duration_minutes") ?? 30);
  const timeZone = String(formData.get("time_zone") ?? "").trim().slice(0, 64) || null;
  const rawSlots = formData.getAll("slot").map((value) => String(value).trim()).filter(Boolean);

  if (title.length < 3 || title.length > 140) return { error: "Give the meeting a title (3–140 characters)." };
  if (description.length > 4000) return { error: "Keep the description under 4,000 characters." };
  if (!DURATIONS.includes(duration)) return { error: "Choose how long the meeting should be." };
  if (rawSlots.length === 0) return { error: "Add at least one time that works for you." };
  if (rawSlots.length > MAX_SLOTS) return { error: `Suggest up to ${MAX_SLOTS} times.` };

  const now = Date.now();
  const starts = new Set<string>();
  for (const raw of rawSlots) {
    const time = Date.parse(raw);
    if (Number.isNaN(time)) return { error: "One of the times could not be read." };
    if (time < now + MIN_LEAD_MS) return { error: "Pick times at least an hour from now." };
    starts.add(new Date(time).toISOString());
  }
  const slots = [...starts].sort().map((start) => ({ start }));

  const supabase = await createClient();
  const inserted = await supabase.from("meeting_requests").insert({
    client_id: session.profile.client_id,
    requested_by: session.userId,
    requester_name: session.profile.full_name?.trim() || null,
    requester_email: session.email,
    title,
    description: description || null,
    duration_minutes: duration,
    slots,
    time_zone: timeZone,
  });
  if (inserted.error) return dbError(inserted.error, "Your request could not be sent.");

  const company = await supabase
    .from("clients")
    .select("company_name")
    .eq("id", session.profile.client_id)
    .maybeSingle();
  after(() =>
    notifyStudioMeetingRequest({
      companyName: (company.data?.company_name as string | undefined) ?? "A client",
      requester: session.profile.full_name?.trim() || session.email,
      title,
      description,
      durationMinutes: duration,
      slots: slots.map((slot) => slot.start),
      timeZone,
    }),
  );

  revalidateMeetings();
  return { notice: "Request sent. You'll get an email when the studio confirms a time." };
}

/** Client: withdraw a request that is still pending. */
export async function cancelMeetingRequest(requestId: string): Promise<ActionState> {
  const session = await requireClient();
  if (session.kind !== "ready" || !session.profile.client_id) {
    return { error: "This login is not linked to a company yet." };
  }
  if (!isUuid(requestId)) return { error: "That request could not be found." };
  const supabase = await createClient();
  const res = await supabase
    .from("meeting_requests")
    .update({ status: "cancelled" })
    .eq("id", requestId)
    .eq("client_id", session.profile.client_id)
    .eq("status", "pending")
    .select("id")
    .maybeSingle();
  if (res.error) return dbError(res.error, "The request could not be cancelled.");
  if (!res.data) return { error: "That request is no longer pending." };
  revalidateMeetings();
  return { notice: "Request cancelled." };
}

async function adminGate(): Promise<{ userId: string } | { error: string }> {
  const session = await requireAdmin();
  if (session.kind !== "ready") return { error: "The CRM is not ready yet." };
  return { userId: session.userId };
}

type PendingRequest = {
  id: string;
  client_id: string;
  requester_email: string;
  title: string;
  description: string | null;
  duration_minutes: number;
  slots: { start: string }[];
  time_zone: string | null;
  status: string;
  clients: { company_name: string } | null;
};

async function loadPending(requestId: string) {
  if (!isUuid(requestId)) return { error: "That request could not be found." } as const;
  const supabase = await createClient();
  const res = await supabase
    .from("meeting_requests")
    .select(
      "id, client_id, requester_email, title, description, duration_minutes, slots, time_zone, status, clients(company_name)",
    )
    .eq("id", requestId)
    .maybeSingle();
  if (res.error) return { error: dbError(res.error, "That request could not be loaded.")?.error ?? "" } as const;
  const row = res.data as unknown as PendingRequest | null;
  if (!row) return { error: "That request could not be found." } as const;
  if (row.status !== "pending") return { error: "That request was already handled." } as const;
  return { row } as const;
}

/** Admin: confirm one of the proposed times. Creates the Google Meet invite for the client. */
export async function approveMeetingRequest(requestId: string, slotStart: string): Promise<ActionState> {
  const gate = await adminGate();
  if ("error" in gate) return gate;
  const loaded = await loadPending(requestId);
  if ("error" in loaded) return { error: loaded.error };
  const { row } = loaded;

  const start = row.slots.map((slot) => slot.start).find((value) => value === slotStart);
  if (!start) return { error: "Pick one of the times the client suggested." };
  if (Date.parse(start) < Date.now()) return { error: "That time has already passed. Decline and ask for new times." };
  const end = new Date(Date.parse(start) + row.duration_minutes * 60_000).toISOString();
  const company = row.clients?.company_name ?? "Client";

  const event = await createGoogleMeetEvent(gate.userId, {
    title: `${row.title} · ${company}`,
    description: row.description ?? undefined,
    start: new Date(start).toISOString(),
    end,
    timeZone: row.time_zone || "UTC",
    attendeeEmails: [row.requester_email],
    withMeet: true,
  });
  if ("error" in event) return { error: event.error };

  const supabase = await createClient();
  const updated = await supabase
    .from("meeting_requests")
    .update({
      status: "approved",
      approved_start: start,
      decided_by: gate.userId,
      decided_at: new Date().toISOString(),
      google_event_id: event.eventId || null,
      meet_link: event.hangoutLink,
    })
    .eq("id", row.id)
    .eq("status", "pending");
  if (updated.error) {
    return dbError(updated.error, "The meeting was created in Google Calendar, but the request could not be updated.");
  }

  after(() =>
    notifyClientMeetingDecision({
      to: [row.requester_email],
      title: row.title,
      approved: true,
      start,
      timeZone: row.time_zone,
      meetLink: event.hangoutLink,
    }),
  );
  revalidateMeetings();
  return { notice: `Approved. ${event.notice}` };
}

/** Admin: decline with an optional note for the client. */
export async function declineMeetingRequest(requestId: string, reason: string): Promise<ActionState> {
  const gate = await adminGate();
  if ("error" in gate) return gate;
  const loaded = await loadPending(requestId);
  if ("error" in loaded) return { error: loaded.error };
  const { row } = loaded;
  const note = reason.trim().slice(0, 1000) || null;

  const supabase = await createClient();
  const updated = await supabase
    .from("meeting_requests")
    .update({
      status: "declined",
      decline_reason: note,
      decided_by: gate.userId,
      decided_at: new Date().toISOString(),
    })
    .eq("id", row.id)
    .eq("status", "pending");
  if (updated.error) return dbError(updated.error, "The request could not be declined.");

  after(() =>
    notifyClientMeetingDecision({
      to: [row.requester_email],
      title: row.title,
      approved: false,
      reason: note,
    }),
  );
  revalidateMeetings();
  return { notice: "Request declined. The client has been emailed." };
}
