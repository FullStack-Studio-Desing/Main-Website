import { adminGate, json } from "@/lib/mobile/admin-http";
import { ticketCounts } from "@/lib/portal/ticket-queries";
import { countPendingMeetingRequests } from "@/lib/portal/meeting-queries";
import { loadAdminInbox } from "@/lib/portal/notification-queries";

export const dynamic = "force-dynamic";

/** The studio admin's identity plus the same badge counts as the /admin nav. */
export async function GET() {
  const who = await adminGate();
  if (who instanceof Response) return who;
  const [counts, meetings, inbox] = await Promise.all([
    ticketCounts({}),
    countPendingMeetingRequests(),
    loadAdminInbox(who.userId, 1),
  ]);
  return json({
    role: "admin",
    email: who.email,
    fullName: who.fullName,
    userId: who.userId,
    counts: {
      supportInbox: counts.ok ? counts.data.adminInbox : 0,
      pendingMeetings: meetings,
      unreadNotifications: inbox.unread,
    },
  });
}
