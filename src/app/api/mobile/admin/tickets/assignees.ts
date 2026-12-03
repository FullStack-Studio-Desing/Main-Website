import "server-only";
import { createClient } from "@/lib/supabase/server";

export type TicketAssignee = { id: string; name: string };

/**
 * Studio admins a ticket can be assigned to (assignTicket / bulkUpdateTickets take their ids).
 * The /admin pages have no assignee picker yet, so there is no shared query to reuse.
 */
export async function listTicketAssignees(): Promise<TicketAssignee[]> {
  const supabase = await createClient();
  const res = await supabase
    .from("profiles")
    .select("id, full_name, email")
    .eq("role", "admin")
    .order("full_name", { ascending: true });
  if (res.error || !res.data) return [];
  return res.data.map((row) => ({
    id: String(row.id),
    name: row.full_name ? String(row.full_name) : String(row.email ?? "Studio"),
  }));
}
