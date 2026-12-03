"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/portal/session";
import { isUuid } from "@/lib/portal/validators";

/** Marks one notification read (RLS limits this to the admin's own rows). */
export async function markNotificationRead(id: string) {
  const session = await requireAdmin();
  if (session.kind !== "ready" || !isUuid(id)) return;
  const supabase = await createClient();
  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", session.userId)
    .is("read_at", null);
  if (error) console.error("[notifications] mark read", error.message);
}

export async function markAllNotificationsRead() {
  const session = await requireAdmin();
  if (session.kind !== "ready") return;
  const supabase = await createClient();
  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", session.userId)
    .is("read_at", null);
  if (error) console.error("[notifications] mark all read", error.message);
  revalidatePath("/admin/notifications");
}
