import type { NextRequest } from "next/server";
import { adminGate, fail, json, readBody, run, str, toFormData } from "@/lib/mobile/admin-http";
import {
  createReport,
  deleteClient,
  deletePayment,
  deletePortalLogin,
  deleteProject,
  deleteReport,
  savePortalLogin,
  updateClientAction,
  updatePaymentStatus,
  updateReport,
} from "@/lib/portal/actions";
import { removePaymentMethod } from "@/lib/portal/billing-actions";
import { saveProjectIntegrations, syncProjectInsightsNow } from "@/lib/portal/insights-actions";
import { mainProjectIdForClient } from "@/server/insights/sync";
import { integrationsForm } from "../../projects/fields";
import { REPORTS_ENABLED } from "@/lib/portal/features";
import { portalPlans } from "@/lib/portal/plans";
import { getClientBundle, getReport } from "@/lib/portal/queries";
import { listAdminTickets } from "@/lib/portal/ticket-queries";
import { clientPersonRoles, isUuid } from "@/lib/portal/validators";
import { loadInsightsPanel } from "@/server/insights/admin-panel";
import { clientFormData } from "../form";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ path: string[] }> };

const notFound = () => fail("That client could not be found.", 404);

/**
 * One client (/admin/clients/<id>, /edit) and its reports (/admin/reports/<id>):
 *   GET form-options               → { plans, personRoles } for Add client
 *   GET <id>                       → ClientDetail data: client, projects, invoices, payments, cards,
 *                                    reports, portal logins, support tickets
 *   GET <id>/insights              → loadInsightsPanel for the client's main project (insights are per project now;
 *                                    new builds use /admin/projects/<id>/insights)
 *   GET reports/<reportId>         → getReport
 */
export async function GET(_request: NextRequest, { params }: Ctx) {
  const who = await adminGate();
  if (who instanceof Response) return who;
  const { path } = await params;

  if (path.length === 1 && path[0] === "form-options") {
    return json({ plans: portalPlans, personRoles: clientPersonRoles });
  }

  if (path[0] === "reports" && path.length === 2) {
    if (!isUuid(path[1])) return fail("That report could not be found.", 404);
    const result = await getReport(path[1]);
    if (!result.ok) return fail("The report could not be loaded.", 500);
    if (!result.data) return fail("That report could not be found.", 404);
    return json(result.data);
  }

  const id = path[0];
  if (!isUuid(id)) return notFound();

  if (path.length === 2 && path[1] === "insights") {
    try {
      const projectId = await mainProjectIdForClient(id);
      if (!projectId) return fail("Add a project for this client to connect its data sources.", 404);
      return json(await loadInsightsPanel(projectId));
    } catch (error) {
      console.error("[mobile/admin/clients] insights panel failed", error);
      return fail("Insights could not be loaded.", 500);
    }
  }

  if (path.length !== 1) return fail("Not found.", 404);
  const [result, ticketsResult] = await Promise.all([getClientBundle(id), listAdminTickets({ clientId: id, limit: 50 })]);
  if (!result.ok) return fail("This client could not be loaded.", 500);
  if (!result.data) return notFound();
  return json({
    ...result.data,
    tickets: ticketsResult.ok ? ticketsResult.data : [],
    ticketsPending: !ticketsResult.ok && ticketsResult.reason === "schema",
    reportsEnabled: REPORTS_ENABLED,
    plans: portalPlans,
    personRoles: clientPersonRoles,
  });
}

/**
 * Client actions (same server actions as the website forms):
 *   POST <id>                                   updateClientAction (client form body)
 *   POST <id>/delete                            deleteClient
 *   POST <id>/logins { email, password?, full_name? }  savePortalLogin → { notice, password? }
 *   POST <id>/logins/<userId>/delete            deletePortalLogin
 *   POST <id>/payments/<paymentId>/status { status }   updatePaymentStatus
 *   POST <id>/payments/<paymentId>/delete       deletePayment
 *   POST <id>/projects/<projectId>/delete       deleteProject
 *   POST <id>/payment-methods/<methodId>/remove removePaymentMethod
 *   POST <id>/reports <report form>             createReport
 *   POST <id>/insights <integrations form>      saveProjectIntegrations (main project)
 *   POST <id>/insights/sync                     syncProjectInsightsNow (main project)
 *   POST reports/<reportId> <report form>       updateReport
 *   POST reports/<reportId>/delete              deleteReport
 */
export async function POST(request: NextRequest, { params }: Ctx) {
  const who = await adminGate();
  if (who instanceof Response) return who;
  const { path } = await params;
  const body = await readBody(request);

  if (path[0] === "reports") {
    const reportId = path[1] ?? "";
    if (!isUuid(reportId)) return fail("That report could not be found.", 404);
    const found = await getReport(reportId);
    if (!found.ok) return fail("The report could not be loaded.", 500);
    if (!found.data) return fail("That report could not be found.", 404);
    const clientId = found.data.client.id;
    if (path.length === 2) return run(() => updateReport(reportId, clientId, null, reportForm(body)));
    if (path.length === 3 && path[2] === "delete") return run(() => deleteReport(reportId, clientId), "Report deleted.");
    return fail("Not found.", 404);
  }

  const id = path[0];
  if (!isUuid(id)) return notFound();
  const [, section, itemId, verb] = path;

  if (path.length === 1) return run(() => updateClientAction(id, null, clientFormData(body)), "Client saved.");
  if (path.length === 2 && section === "delete") return run(() => deleteClient(id), "Client deleted.");

  if (section === "logins") {
    if (path.length === 2) {
      const form = toFormData({ email: str(body.email), password: str(body.password), full_name: str(body.full_name) });
      return run(() => savePortalLogin(id, null, form));
    }
    if (path.length === 4 && verb === "delete") return run(() => deletePortalLogin(id, itemId), "Portal access removed.");
  }

  if (section === "payments" && path.length === 4) {
    if (verb === "status") {
      return run(async () => {
        await updatePaymentStatus(id, toFormData({ id: itemId, status: str(body.status) }));
        return { notice: "Payment updated." };
      });
    }
    if (verb === "delete") {
      return run(async () => {
        await deletePayment(id, itemId);
        return { notice: "Payment deleted." };
      });
    }
  }

  if (section === "projects" && path.length === 4 && verb === "delete") {
    return run(async () => {
      await deleteProject(id, itemId);
      return { notice: "Project deleted." };
    });
  }

  if (section === "payment-methods" && path.length === 4 && verb === "remove") {
    return run(() => removePaymentMethod(id, itemId));
  }

  if (section === "reports" && path.length === 2) {
    return run(() => createReport(id, null, reportForm(body)), "Report filed.");
  }

  if (section === "insights") {
    const projectId = await mainProjectIdForClient(id);
    if (!projectId) return fail("Add a project for this client to connect its data sources.", 404);
    if (path.length === 2) return run(() => saveProjectIntegrations(projectId, null, integrationsForm(body)));
    if (path.length === 3 && path[2] === "sync") return run(() => syncProjectInsightsNow(projectId, null));
  }

  return fail("Not found.", 404);
}

/** ReportForm fields. */
function reportForm(body: Record<string, unknown>) {
  return toFormData({
    title: str(body.title),
    period_label: str(body.period_label),
    summary: str(body.summary),
    traffic: str(body.traffic),
    campaigns: str(body.campaigns),
    pipeline: str(body.pipeline),
    actions: str(body.actions),
    status: str(body.status),
  });
}
