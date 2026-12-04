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
import { deleteProject, updateProject } from "@/lib/portal/actions";
import {
  confirmProjectContractUploads,
  deleteProjectContract,
  requestProjectContractUploads,
  setContractRequiresAcceptance,
  setProjectContractVisibility,
  updateProjectContractLabel,
} from "@/lib/portal/contract-actions";
import {
  createTask,
  createUpdate,
  deleteTask,
  deleteUpdate,
  setTaskStatus,
  updateTask,
  updateUpdate,
} from "@/lib/portal/project-actions";
import { saveProjectIntegrations, syncProjectInsightsNow } from "@/lib/portal/insights-actions";
import { getProjectWorkspace } from "@/lib/portal/project-queries";
import { loadInsightsPanel } from "@/server/insights/admin-panel";
import { getProject, listClientOptions } from "@/lib/portal/queries";
import { listAdminTickets } from "@/lib/portal/ticket-queries";
import type { TaskStatus } from "@/lib/portal/types";
import { isUuid } from "@/lib/portal/validators";
import { integrationsForm, projectFields } from "../fields";

/**
 * Studio CRM projects for the native app: the /admin/projects/[id] workspace (overview, tasks,
 * updates, contracts, billing) and the same server actions its forms and menus call.
 */

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ path: string[] }> };

export async function GET(_request: NextRequest, { params }: Ctx) {
  const who = await adminGate();
  if (who instanceof Response) return who;
  const [id, ...rest] = (await params).path;

  // Client options for the "New project" picker.
  if (id === "clients" && rest.length === 0) {
    const result = await listClientOptions();
    if (!result.ok) return fail("Clients could not be loaded.", 500);
    return json({ clients: result.data });
  }

  // Insights tab: numbers + data sources (slow Google pickers, so lazy like the client one was).
  if (isUuid(id) && rest.length === 1 && rest[0] === "insights") {
    try {
      return json(await loadInsightsPanel(id));
    } catch (error) {
      console.error("[mobile/admin/projects] insights panel failed", error);
      return fail("Insights could not be loaded.", 500);
    }
  }

  if (!isUuid(id) || rest.length) return fail("Project not found.", 404);
  const [result, ticketsRes] = await Promise.all([
    getProjectWorkspace(id),
    listAdminTickets({ projectId: id, limit: 50 }),
  ]);
  if (!result.ok) return fail("This project could not be loaded.", 500);
  if (!result.data) return fail("Project not found.", 404);
  return json({
    ...result.data,
    tickets: ticketsRes.ok ? ticketsRes.data : [],
    ticketsPending: !ticketsRes.ok && ticketsRes.reason === "schema",
  });
}

/** The project's client, read from the row so the app never decides which client a project is on. */
async function projectClient(projectId: string) {
  if (!isUuid(projectId)) return null;
  const result = await getProject(projectId);
  return result.ok && result.data ? result.data.client.id : null;
}

export async function POST(request: NextRequest, { params }: Ctx) {
  const who = await adminGate();
  if (who instanceof Response) return who;
  const path = (await params).path;
  const body = await readBody(request);
  const [first, second, third] = path;

  // ---- Tasks (TaskBoard.tsx)
  if (first === "tasks" && second) {
    if (path.length === 2) {
      return run(() =>
        updateTask(
          second,
          null,
          toFormData({
            title: str(body.title),
            status: str(body.status),
            due_on: str(body.dueOn),
            details: str(body.details),
          }),
        ),
      );
    }
    if (third === "status") return run(() => setTaskStatus(second, str(body.status) as TaskStatus));
    if (third === "delete") return run(() => deleteTask(second), "Task deleted.");
  }

  // ---- Updates (UpdatesFeed.tsx)
  if (first === "updates" && second) {
    if (path.length === 2) {
      return run(() => updateUpdate(second, null, toFormData(updateFields(body))));
    }
    if (third === "delete") return run(() => deleteUpdate(second), "Update deleted.");
  }

  // ---- Contracts (ContractsPanel.tsx)
  if (first === "contracts" && second === "confirm" && path.length === 2) {
    return run(() => confirmProjectContractUploads(idList(body.ids)));
  }
  if (first === "contracts" && second && path.length === 3) {
    if (third === "visibility") {
      return run(() => setProjectContractVisibility(second, body.visible === true));
    }
    if (third === "acceptance") {
      return run(() => setContractRequiresAcceptance(second, body.required === true));
    }
    if (third === "label") {
      return run(() => updateProjectContractLabel(second, str(body.label).trim() || null));
    }
    if (third === "delete") return run(() => deleteProjectContract(second));
  }

  // ---- One project
  if (isUuid(first)) {
    const projectId = first;
    if (path.length === 1) {
      const clientId = await projectClient(projectId);
      if (!clientId) return fail("That project could not be found.", 404);
      return run(() =>
        updateProject(projectId, clientId, null, toFormData(projectFields(body, false))),
      );
    }
    if (second === "delete" && path.length === 2) {
      const clientId = await projectClient(projectId);
      if (!clientId) return fail("That project could not be found.", 404);
      // deleteProject reports nothing; check the row is gone so the app can tell the admin.
      const result = await run(() => deleteProject(clientId, projectId), "Project deleted.");
      if (result.status !== 200) return result;
      if (await projectClient(projectId)) return fail("The project could not be deleted.", 500);
      return json({ ok: true, notice: "Project deleted." });
    }
    if (second === "tasks" && path.length === 2) {
      return run(() =>
        createTask(
          projectId,
          null,
          toFormData({
            title: str(body.title),
            due_on: str(body.dueOn),
            details: str(body.details),
            status: str(body.status),
          }),
        ),
      );
    }
    if (second === "updates" && path.length === 2) {
      return run(() => createUpdate(projectId, null, toFormData(updateFields(body))));
    }
    if (second === "insights" && path.length === 2) {
      return run(() => saveProjectIntegrations(projectId, null, integrationsForm(body)));
    }
    if (second === "insights" && third === "sync" && path.length === 3) {
      return run(() => syncProjectInsightsNow(projectId, null));
    }
    if (second === "contracts" && third === "uploads" && path.length === 3) {
      return run(() =>
        requestProjectContractUploads(
          projectId,
          fileList(body.files),
          str(body.label).trim() || null,
        ),
      );
    }
  }

  return fail("Not found.", 404);
}

/** Same fields as UpdatesFeed's form: body, kind, and the "Visible to client" switch. */
function updateFields(body: Record<string, unknown>) {
  return {
    body: str(body.body),
    kind: str(body.kind),
    visible_to_client: body.visibleToClient === true,
  };
}
