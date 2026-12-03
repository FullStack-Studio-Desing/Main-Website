import type { NextRequest } from "next/server";
import { adminGate, fail, json, readBody, run, str, toFormData } from "@/lib/mobile/admin-http";
import { listClients, listProjects } from "@/lib/portal/queries";
import { approveMeetingRequest, declineMeetingRequest } from "@/lib/portal/meeting-actions";
import { createClientTask } from "@/lib/portal/project-actions";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ path: string[] }> };

/** GET task-options: active clients and their open projects for "Add a task" (same lists as /admin). */
export async function GET(_request: NextRequest, { params }: Ctx) {
  const who = await adminGate();
  if (who instanceof Response) return who;
  const { path } = await params;
  if (path.length !== 1 || path[0] !== "task-options") return fail("Not found.", 404);
  const [clientsResult, projectsResult] = await Promise.all([listClients(), listProjects()]);
  if (!clientsResult.ok) return fail("Clients could not be loaded.", 500);
  return json({
    clients: clientsResult.data.clients
      .filter((client) => client.status !== "archived")
      .map((client) => ({ id: client.id, name: client.company_name }))
      .sort((a, b) => a.name.localeCompare(b.name)),
    projects: (projectsResult.ok ? projectsResult.data : [])
      .filter((project) => project.status !== "completed" && project.status !== "cancelled")
      .map((project) => ({ id: project.id, name: project.name, client_id: project.client_id })),
  });
}

/**
 * Dashboard actions:
 *   GET  task-options
 *   POST meeting-requests/<id>/approve { slotStart }
 *   POST meeting-requests/<id>/decline { reason }
 *   POST tasks { client_id, project_id | "general", title, details?, status?, priority?, due_on? }
 */
export async function POST(request: NextRequest, { params }: Ctx) {
  const who = await adminGate();
  if (who instanceof Response) return who;
  const { path } = await params;
  const body = await readBody(request);

  if (path[0] === "meeting-requests" && path.length === 3) {
    const id = path[1];
    if (path[2] === "approve") return run(() => approveMeetingRequest(id, str(body.slotStart)));
    if (path[2] === "decline") return run(() => declineMeetingRequest(id, str(body.reason)));
  }

  if (path[0] === "tasks" && path.length === 1) {
    const form = toFormData({
      client_id: str(body.client_id),
      project_id: str(body.project_id),
      title: str(body.title),
      details: str(body.details),
      status: str(body.status),
      priority: str(body.priority),
      due_on: str(body.due_on),
    });
    return run(() => createClientTask(null, form));
  }

  return fail("Not found.", 404);
}
