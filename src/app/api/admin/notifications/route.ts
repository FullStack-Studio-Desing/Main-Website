import { NextResponse } from "next/server";
import { getSession } from "@/lib/portal/session";
import { loadAdminInbox } from "@/lib/portal/notification-queries";

export const dynamic = "force-dynamic";

/** The bell polls this for new client activity. */
export async function GET() {
  const session = await getSession();
  if (session.kind !== "ready" || session.profile.role !== "admin") {
    return NextResponse.json({ error: "Not allowed" }, { status: 401 });
  }
  const inbox = await loadAdminInbox(session.userId);
  return NextResponse.json(inbox, { headers: { "Cache-Control": "no-store" } });
}
