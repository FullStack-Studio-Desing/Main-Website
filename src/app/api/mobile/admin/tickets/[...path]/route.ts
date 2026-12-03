import type { NextRequest } from "next/server";
import {
  adminGate,
  fail,
  fileList,
  idList,
  json,
  readBody,
  run,
  str,
  toFormData,
} from "@/lib/mobile/admin-http";
import { createClient } from "@/lib/supabase/server";
import { getAdminTicket } from "@/lib/portal/ticket-queries";
import { listClientOptions, listProjects } from "@/lib/portal/queries";
import {
  adminReply,
  assignTicket,
  bulkUpdateTickets,
  confirmTicketUploads,
  createTaskFromTicket,
  markTicketRead,
  requestTicketUploads,
  setTicketCategory,
  setTicketPriority,
  setTicketStatus,
  startTicketTimer,
  stopTicketTimer,
} from "@/lib/portal/ticket-actions";
import type { TicketDetail } from "@/lib/portal/types";
import { listTicketAssignees } from "../assignees";

/**
 * Support section of the studio CRM API (/admin/tickets on the website). Same queries and
 * server actions as the ticket pipeline and TicketConversation in admin mode.
 */

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ path: string[] }> };

export async function GET(_request: NextRequest, { params }: Ctx) {
  const who = await adminGate();
  if (who instanceof Response) return who;
  const path = (await params).path;

  // GET form — clients and projects for the new-ticket form.
  if (path.length === 1 && path[0] === "form") {
    const [clientsRes, projectsRes] = await Promise.all([listClientOptions(), listProjects()]);
    if (!clientsRes.ok || !projectsRes.ok) return fail("The form could not be loaded.", 500);
    return json({
      clients: clientsRes.data,
      projects: projectsRes.data.map((project) => ({
        id: project.id,
        name: project.name,
        status: project.status,
        client_id: project.client_id,
      })),
    });
  }

  // GET <number> — loadAdminTicketDetail: full thread with internal notes and time sessions.
  if (path.length === 1) {
    const number = decodeURIComponent(path[0]);
    const [result, assignees] = await Promise.all([getAdminTicket(number), listTicketAssignees()]);
    if (!result.ok) return fail("This ticket could not be loaded.", 500);
    if (!result.data) return fail("Ticket not found.", 404);
    let linkedTask: TicketDetail["linkedTask"] = null;
    if (result.data.ticket.task_id) {
      const supabase = await createClient();
      const task = await supabase
        .from("project_tasks")
        .select("id, project_id, title, status")
        .eq("id", result.data.ticket.task_id)
        .maybeSingle();
      linkedTask = (task.data as TicketDetail["linkedTask"]) ?? null;
    }
    return json({ ...result.data, linkedTask, assignees });
  }

  return fail("Not found.", 404);
}

export async function POST(request: NextRequest, { params }: Ctx) {
  const who = await adminGate();
  if (who instanceof Response) return who;
  const path = (await params).path;
  const body = await readBody(request);
  const route = path.join("/");

  if (route === "uploads") {
    return run(() => requestTicketUploads(str(body.ticketId), fileList(body.files)));
  }
  if (route === "uploads/confirm") {
    return run(() => confirmTicketUploads(idList(body.ids), str(body.messageId)));
  }
  if (route === "bulk") {
    const patch: { status?: string; assigned_to?: string } = {};
    if (typeof body.status === "string") patch.status = body.status;
    if (typeof body.assigneeId === "string") patch.assigned_to = body.assigneeId;
    return run(() => bulkUpdateTickets(idList(body.numbers), patch));
  }

  if (path.length !== 2) return fail("Not found.", 404);
  const number = decodeURIComponent(path[0]);
  switch (path[1]) {
    case "reply":
      return run(() =>
        adminReply(
          number,
          null,
          toFormData({
            body: str(body.body),
            kind: str(body.kind) === "internal_note" ? "internal_note" : "reply",
            status: str(body.status) || undefined,
            has_attachments: body.hasAttachments ? "1" : undefined,
          }),
        ),
      );
    case "status":
      return run(() => setTicketStatus(number, str(body.status)));
    case "priority":
      return run(() => setTicketPriority(number, str(body.priority)));
    case "category":
      return run(() => setTicketCategory(number, str(body.category)));
    case "assign":
      return run(() => assignTicket(number, str(body.assigneeId)));
    case "task":
      return run(() => createTaskFromTicket(number));
    case "start-timer":
      return run(() => startTicketTimer(number));
    case "stop-timer":
      return run(() => stopTicketTimer(number));
    case "read":
      return run(() => markTicketRead(number, "studio"));
    default:
      return fail("Not found.", 404);
  }
}
