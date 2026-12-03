import { adminGate, fail, run } from "@/lib/mobile/admin-http";
import { markAllNotificationsRead, markNotificationRead } from "@/lib/portal/notification-actions";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ path: string[] }> };

/** POST read-all, POST <id>/read. */
export async function POST(_request: Request, { params }: Ctx) {
  const who = await adminGate();
  if (who instanceof Response) return who;
  const { path } = await params;
  if (path.length === 1 && path[0] === "read-all") return run(() => markAllNotificationsRead());
  if (path.length === 2 && path[1] === "read") return run(() => markNotificationRead(path[0]));
  return fail("Not found.", 404);
}
