import "server-only";
import { createClient } from "@/lib/supabase/server";
import { isSchemaError } from "@/lib/portal/errors";
import type { MeetingRequestRecord } from "@/lib/portal/types";

const COLUMNS =
  "id, client_id, requested_by, requester_name, requester_email, title, description, duration_minutes, slots, time_zone, status, approved_start, decided_at, decline_reason, meet_link, created_at";

/** `ready` is false until the meeting requests migration has run. */
export type MeetingRequestsResult = { ready: boolean; requests: MeetingRequestRecord[] };

function mapRow(row: Record<string, unknown>): MeetingRequestRecord {
  const slots = Array.isArray(row.slots) ? (row.slots as { start?: unknown }[]) : [];
  return {
    ...(row as unknown as MeetingRequestRecord),
    slots: slots
      .map((slot) => ({ start: String(slot.start ?? "") }))
      .filter((slot) => slot.start)
      .sort((a, b) => Date.parse(a.start) - Date.parse(b.start)),
  };
}

function soft(error: { code?: string; message?: string }): MeetingRequestsResult {
  if (!isSchemaError(error)) console.error("[meeting-requests]", error.code, error.message);
  return { ready: !isSchemaError(error), requests: [] };
}

export async function listClientMeetingRequests(clientId: string): Promise<MeetingRequestsResult> {
  const supabase = await createClient();
  const res = await supabase
    .from("meeting_requests")
    .select(COLUMNS)
    .eq("client_id", clientId)
    .order("created_at", { ascending: false })
    .limit(30);
  if (res.error) return soft(res.error);
  return { ready: true, requests: (res.data ?? []).map((row) => mapRow(row as Record<string, unknown>)) };
}

/** Admin: pending requests (oldest first) plus the last few decisions. */
export async function listAdminMeetingRequests(): Promise<MeetingRequestsResult> {
  const supabase = await createClient();
  const res = await supabase
    .from("meeting_requests")
    .select(`${COLUMNS}, clients(company_name)`)
    .eq("status", "pending")
    .order("created_at", { ascending: true })
    .limit(50);
  if (res.error) return soft(res.error);
  return {
    ready: true,
    requests: (res.data ?? []).map((row) => {
      const record = row as Record<string, unknown> & { clients?: { company_name?: string } | null };
      return { ...mapRow(record), company_name: record.clients?.company_name ?? "Client" };
    }),
  };
}

export async function countPendingMeetingRequests(): Promise<number> {
  const supabase = await createClient();
  const res = await supabase
    .from("meeting_requests")
    .select("id", { count: "exact", head: true })
    .eq("status", "pending");
  return res.error ? 0 : (res.count ?? 0);
}
