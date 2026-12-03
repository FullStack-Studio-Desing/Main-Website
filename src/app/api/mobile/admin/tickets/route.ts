import type { NextRequest } from "next/server";
import { adminGate, fail, json, readBody, run, str, toFormData } from "@/lib/mobile/admin-http";
import { listAdminTickets } from "@/lib/portal/ticket-queries";
import { adminCreateTicket } from "@/lib/portal/ticket-actions";
import { isUuid } from "@/lib/portal/validators";
import { listTicketAssignees } from "./assignees";

export const dynamic = "force-dynamic";

/** GET /api/mobile/admin/tickets[?client=] — the /admin/tickets board: every ticket plus the studio team. */
export async function GET(request: NextRequest) {
  const who = await adminGate();
  if (who instanceof Response) return who;
  const clientId = request.nextUrl.searchParams.get("client");
  const [listRes, assignees] = await Promise.all([
    listAdminTickets({
      status: "all",
      clientId: clientId && isUuid(clientId) ? clientId : undefined,
      limit: 200,
    }),
    listTicketAssignees(),
  ]);
  if (!listRes.ok) return fail("Tickets could not be loaded.", 500);
  return json({ tickets: listRes.data, assignees });
}

/** POST /api/mobile/admin/tickets — adminCreateTicket (a ticket opened on a client's behalf). */
export async function POST(request: NextRequest) {
  const who = await adminGate();
  if (who instanceof Response) return who;
  const body = await readBody(request);
  const response = await run(() =>
    adminCreateTicket(
      null,
      toFormData({
        client_id: str(body.clientId),
        project_id: str(body.projectId),
        category: str(body.category) || undefined,
        priority: str(body.priority) || undefined,
        title: str(body.title),
        description: str(body.description),
      }),
    ),
  );
  if (!response.ok) return response;
  // adminCreateTicket only reports "Ticket <number> created."; hand the number back so the app can open it.
  const result = (await response.json()) as { notice?: string };
  const number = result.notice?.match(/^Ticket (\S+) created\.$/)?.[1];
  return json({ ...result, ...(number ? { number } : {}) });
}
