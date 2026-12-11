import "server-only";
import { createClient } from "@/lib/supabase/server";
import { isSchemaError } from "@/lib/portal/errors";
import { isSupabaseConfigured } from "@/lib/supabase/env";

/** What a client did; matches the triggers in 20261203150000_admin_notifications.sql. */
export type AdminNotificationKind =
  | "ticket_opened"
  | "ticket_reply"
  | "meeting_request"
  | "payment"
  | "contract"
  | "feedback"
  | "card"
  | "email";

export type AdminNotification = {
  id: string;
  kind: AdminNotificationKind | null;
  title: string;
  body: string;
  path: string | null;
  client_id: string | null;
  read_at: string | null;
  created_at: string;
};

export type AdminInbox = { items: AdminNotification[]; unread: number };

const EMPTY: AdminInbox = { items: [], unread: 0 };

/** The signed-in admin's newest notifications and unread count. Never throws; empty until the migration runs. */
export async function loadAdminInbox(userId: string, limit = 30): Promise<AdminInbox> {
  if (!isSupabaseConfigured()) return EMPTY;
  try {
    const supabase = await createClient();
    const [items, unread] = await Promise.all([
      supabase
        .from("notifications")
        .select("id, kind, title, body, path, client_id, read_at, created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(limit),
      supabase
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .is("read_at", null),
    ]);
    if (items.error || unread.error) {
      const error = items.error ?? unread.error;
      if (error && !isSchemaError(error)) console.error("[notifications]", error.message);
      return EMPTY;
    }
    return { items: (items.data ?? []) as AdminNotification[], unread: unread.count ?? 0 };
  } catch (error) {
    console.error("[notifications]", error);
    return EMPTY;
  }
}
