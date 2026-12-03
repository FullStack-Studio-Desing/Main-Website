import { adminGate, json } from "@/lib/mobile/admin-http";
import { loadAdminInbox } from "@/lib/portal/notification-queries";

export const dynamic = "force-dynamic";

/** The admin's notification history, same size as /admin/notifications. */
export async function GET() {
  const who = await adminGate();
  if (who instanceof Response) return who;
  return json(await loadAdminInbox(who.userId, 150));
}
