import { after, NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/portal/session";
import { createClient } from "@/lib/supabase/server";
import { getPortalOverview } from "@/lib/portal/portal-overview";
import { getClientProjectActivity, getProjectWorkspace } from "@/lib/portal/project-queries";
import { getClientTicket, listClientTickets } from "@/lib/portal/ticket-queries";
import { getClientBundle, getPortalHome } from "@/lib/portal/queries";
import { getInvoiceDetail, loadInvoiceTokens } from "@/lib/portal/invoice-queries";
import { companyEmails, listCompanyLogins } from "@/lib/portal/company-queries";
import { listClientMeetingRequests } from "@/lib/portal/meeting-queries";
import { getPortalNavCounts } from "@/lib/portal/portal-nav";
import { listClientMeetings } from "@/server/google/client-meetings";
import { listSavedCards } from "@/server/billing/saved-cards";
import { listClientProjectInsights, refreshClientInsightsIfStale } from "@/server/insights/sync";
import { GOOGLE_SCHEDULE_URL } from "@/lib/scheduling";
import { isUuid } from "@/lib/portal/validators";
import {
  confirmTicketUploads,
  createTicket,
  markTicketRead,
  reopenTicket,
  replyToTicket,
  requestTicketUploads,
  resolveTicket,
} from "@/lib/portal/ticket-actions";
import { acceptContract, submitUpdateFeedback } from "@/lib/portal/client-project-actions";
import { confirmClientProjectUploads, requestClientProjectUploads } from "@/lib/portal/contract-actions";
import { cancelMeetingRequest, requestMeeting } from "@/lib/portal/meeting-actions";
import { updateCompanyContacts } from "@/lib/portal/company-actions";
import { removePaymentMethod, savePortalPaymentMethod } from "@/lib/portal/billing-actions";
import { createAdminClient, hasServiceRole } from "@/lib/supabase/admin";
import { notifyStudioAccountDeleted } from "@/server/billing/ticket-mail";

/**
 * JSON API for the native client app. Every call carries `Authorization: Bearer <supabase jwt>`;
 * createClient() and getSession() pick that up, so these handlers reuse the exact portal
 * queries and server actions the web portal runs, with the same RLS and validation.
 */

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ path: string[] }> };
type Ready = { email: string; userId: string; clientId: string; fullName: string | null };

// Studio-internal fields the portal never renders.
const PRIVATE_KEYS = new Set([
  "notes",
  "billing_notes",
  "mp_customer_id",
  "mp_card_id",
  "mp_order_id",
  "mp_refund_id",
  "r2_key",
]);

function scrub<T>(value: T): T {
  if (Array.isArray(value)) return value.map(scrub) as T;
  if (value && typeof value === "object" && !(value instanceof Date)) {
    const out: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      if (!PRIVATE_KEYS.has(key)) out[key] = scrub(item);
    }
    return out as T;
  }
  return value;
}

const json = (data: unknown, status = 200) =>
  NextResponse.json(scrub(data), { status, headers: { "Cache-Control": "no-store" } });
const fail = (error: string, status = 400) => json({ error }, status);

/** Server actions end some flows with redirect(); for the app that just means success. */
function isRedirect(error: unknown) {
  const digest = (error as { digest?: unknown } | null)?.digest;
  return typeof digest === "string" && digest.startsWith("NEXT_REDIRECT");
}

async function run<T>(action: () => Promise<T>, redirectNotice = "Saved."): Promise<NextResponse> {
  try {
    const result = (await action()) as { error?: string } | null | undefined;
    if (result?.error) return fail(result.error);
    return json({ ok: true, ...(result ?? {}) });
  } catch (error) {
    if (isRedirect(error)) return json({ ok: true, notice: redirectNotice });
    console.error("[mobile] action failed", error);
    return fail("Something went wrong. Try again.", 500);
  }
}

async function gate(): Promise<Ready | NextResponse> {
  const session = await getSession();
  if (session.kind === "unconfigured" || session.kind === "schema") {
    return fail("The portal is not available right now.", 503);
  }
  if (session.kind !== "ready") return fail("Sign in required.", 401);
  if (session.profile.role === "admin") {
    // The app switches to the studio CRM when /me answers with this code (see /api/mobile/admin).
    return json({ error: "Studio admin account.", code: "admin" }, 403);
  }
  if (!session.profile.client_id) {
    return fail("This login is not linked to a company yet. Ask the studio to finish the setup.", 409);
  }
  return {
    email: session.email,
    userId: session.userId,
    clientId: session.profile.client_id,
    fullName: session.profile.full_name,
  };
}

function toFormData(fields: Record<string, unknown>) {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    if (value === undefined || value === null) continue;
    if (Array.isArray(value)) value.forEach((item) => form.append(key, String(item)));
    else form.append(key, String(value));
  }
  return form;
}

async function readBody(request: NextRequest): Promise<Record<string, unknown>> {
  const body = await request.json().catch(() => null);
  return body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>) : {};
}

const str = (value: unknown) => (typeof value === "string" ? value : "");

function fileList(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object")
    .map((item) => ({ name: str(item.name), type: str(item.type), size: Number(item.size) || 0 }));
}

function idList(value: unknown) {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

export async function GET(request: NextRequest, { params }: Ctx) {
  const path = (await params).path;
  const who = await gate();
  if (who instanceof NextResponse) return who;
  const { clientId } = who;
  const origin = request.nextUrl.origin;
  const [section, id] = path;

  switch (section) {
    case "me": {
      const supabase = await createClient();
      const [counts, projectsRes, clientRes] = await Promise.all([
        getPortalNavCounts(clientId),
        supabase
          .from("projects")
          .select("id, name, status")
          .eq("client_id", clientId)
          .order("created_at", { ascending: false }),
        supabase.from("clients").select("company_name, plan_name").eq("id", clientId).maybeSingle(),
      ]);
      return json({
        email: who.email,
        fullName: who.fullName,
        clientId,
        companyName: clientRes.data?.company_name ?? null,
        planName: clientRes.data?.plan_name ?? null,
        counts,
        projects: projectsRes.data ?? [],
      });
    }

    case "overview": {
      const [result, sites] = await Promise.all([getPortalOverview(clientId), listClientProjectInsights(clientId).catch(() => [])]);
      // `insights` stays one object for existing app builds: the main site's numbers.
      const main = sites.find((site) => site.data.search || site.data.traffic || site.data.ads) ?? sites[0];
      // Stale snapshots refresh after this response, so the app's next load has current numbers.
      after(() => refreshClientInsightsIfStale(clientId));
      if (!result.ok) return fail("Your overview could not be loaded.", 500);
      if (!result.data) return fail("We could not find a company for this login.", 404);
      // Always an object, so the app stops showing its sample cards; empty until sources are connected.
      // The app loads tickets from its own endpoint.
      const { tickets: _tickets, ...overview } = result.data;
      return json({
        ...overview,
        insights: main?.data ?? {},
        // Every site's numbers, for clients with several projects.
        projectInsights: sites.map((site) => ({ projectId: site.project_id, projectName: site.project_name, insights: site.data })),
      });
    }

    case "projects": {
      if (!id) {
        const result = await getClientProjectActivity(clientId);
        if (!result.ok) return fail("Projects could not be loaded.", 500);
        return json(result.data);
      }
      if (!isUuid(id)) return fail("Project not found.", 404);
      const [result, ticketsRes] = await Promise.all([getProjectWorkspace(id), listClientTickets(clientId)]);
      if (!result.ok) return fail("This project could not be loaded.", 500);
      if (!result.data || result.data.client.id !== clientId) return fail("Project not found.", 404);
      const workspace = result.data;
      return json({
        ...workspace,
        // Same filters the web workspace applies before rendering.
        updates: workspace.updates.filter((update) => update.visible_to_client),
        contracts: workspace.contracts.filter((contract) => contract.visible_to_client),
        tickets: ticketsRes.ok ? ticketsRes.data.filter((ticket) => ticket.project_id === id) : [],
      });
    }

    case "tickets": {
      if (!id) {
        const result = await listClientTickets(clientId);
        if (!result.ok) return fail("Tickets could not be loaded.", 500);
        return json(result.data);
      }
      const result = await getClientTicket(clientId, decodeURIComponent(id));
      if (!result.ok) return fail("This ticket could not be loaded.", 500);
      if (!result.data) return fail("Ticket not found.", 404);
      return json({
        ...result.data,
        messages: result.data.messages.filter((message) => message.kind !== "internal_note"),
      });
    }

    case "ticket-form": {
      // Projects for the picker, plus the same ?invoice= prefill as /portal/tickets/new.
      const supabase = await createClient();
      const projectsRes = await supabase
        .from("projects")
        .select("id, name, status")
        .eq("client_id", clientId)
        .order("status", { ascending: true })
        .order("name", { ascending: true });
      let prefill: Record<string, string> | null = null;
      const invoiceId = request.nextUrl.searchParams.get("invoice");
      if (invoiceId && isUuid(invoiceId)) {
        const invoice = await supabase
          .from("invoices")
          .select("number, title, project_id")
          .eq("id", invoiceId)
          .eq("client_id", clientId)
          .maybeSingle();
        if (invoice.data) {
          prefill = {
            category: "billing",
            title: `Question about invoice ${invoice.data.number}`,
            description: `Invoice ${invoice.data.number} (${invoice.data.title}):\n\n`,
            ...(invoice.data.project_id ? { projectId: String(invoice.data.project_id) } : {}),
          };
        }
      }
      return json({ projects: projectsRes.data ?? [], prefill });
    }

    case "meetings": {
      const bundle = await getClientBundle(clientId);
      if (!bundle.ok || !bundle.data) return fail("Meetings could not be loaded.", 500);
      const logins = (await listCompanyLogins(clientId)) ?? [];
      const emails = companyEmails(bundle.data.client, [
        ...logins,
        { id: who.userId, email: who.email, full_name: null },
      ]);
      const [meetings, requests] = await Promise.all([
        listClientMeetings(emails),
        listClientMeetingRequests(clientId),
      ]);
      return json({ meetings, requests, scheduleUrl: GOOGLE_SCHEDULE_URL });
    }

    case "payments": {
      const result = await getPortalHome(clientId);
      if (!result.ok) return fail("Payments could not be loaded.", 500);
      if (!result.data) return fail("We could not find your company record.", 404);
      const { client, invoices, payments, paymentMethods, projects } = result.data;
      const [tokens, savedCards] = await Promise.all([
        loadInvoiceTokens(invoices.map((invoice) => invoice.id)),
        listSavedCards(clientId),
      ]);
      const payUrls = Object.fromEntries(
        invoices.map((invoice) => [invoice.id, tokens[invoice.id] ? `${origin}/pay/${tokens[invoice.id]}` : null]),
      );
      return json({
        client,
        invoices: invoices.map(({ public_token: _token, ...invoice }) => invoice),
        payments,
        methods: paymentMethods,
        payUrls,
        projectNames: Object.fromEntries(projects.map((project) => [project.id, project.name])),
        mpPublicKey: process.env.MP_PUBLIC_KEY?.trim() || null,
        // In-app pay mints a one-time token from the MP card id plus the CVC, exactly what
        // the public /pay/<token> page hands MP.js. Named card_ref so scrub() keeps it.
        payCards: savedCards.map((card) => ({ id: card.id, card_ref: card.mpCardId })),
      });
    }

    case "invoices": {
      if (!id || !isUuid(id)) return fail("Invoice not found.", 404);
      const result = await getInvoiceDetail(id);
      if (!result.ok) return fail("This invoice could not be loaded.", 500);
      if (!result.data || result.data.invoice.client_id !== clientId) return fail("Invoice not found.", 404);
      const { invoice, client, project, payments } = result.data;
      if (invoice.status === "draft" || invoice.status === "void") return fail("Invoice not found.", 404);
      const token = invoice.public_token;
      const { public_token: _token, ...safeInvoice } = invoice;
      return json({
        invoice: safeInvoice,
        client: { company_name: client.company_name, contact_name: client.contact_name, email: client.email },
        project: project ? { id: project.id, name: project.name } : null,
        payments,
        payUrl: token ? `${origin}/pay/${token}` : null,
        pdfUrl: token ? `${origin}/api/pay/${token}/pdf` : null,
      });
    }

    case "company": {
      const [result, logins] = await Promise.all([getClientBundle(clientId), listCompanyLogins(clientId)]);
      if (!result.ok) return fail("Your company could not be loaded.", 500);
      if (!result.data) return fail("We could not find your company record.", 404);
      return json({ client: result.data.client, logins, currentEmail: who.email });
    }

    default:
      return fail("Not found.", 404);
  }
}

/**
 * In-app account deletion (App Store Guideline 5.1.1(v)). Runs before gate() so logins that are
 * not linked to a company yet can delete themselves too. Only the signed-in client's own auth user
 * is removed; the company, projects, tickets, invoices and payments stay with the studio.
 */
async function deleteOwnAccount(body: Record<string, unknown>): Promise<NextResponse> {
  const session = await getSession();
  if (session.kind === "unconfigured" || session.kind === "schema") {
    return fail("The portal is not available right now.", 503);
  }
  if (session.kind !== "ready") return fail("Sign in required.", 401);
  if (session.profile.role !== "client") {
    return fail("Studio accounts can't be deleted from the app.", 403);
  }
  if (body.confirm !== true) return fail("Confirm the deletion to continue.", 400);
  if (!hasServiceRole()) return fail("Account deletion is not available right now. Try again later.", 503);

  const admin = createAdminClient();
  let companyName: string | null = null;
  if (session.profile.client_id) {
    const { data } = await admin
      .from("clients")
      .select("company_name")
      .eq("id", session.profile.client_id)
      .maybeSingle();
    companyName = (data as { company_name?: string | null } | null)?.company_name ?? null;
  }

  const removed = await admin.auth.admin.deleteUser(session.userId);
  if (removed.error) {
    console.error("[mobile] account delete failed", removed.error.message);
    return fail("We couldn't delete your account. Try again.", 500);
  }

  const notice = { email: session.email, fullName: session.profile.full_name, companyName };
  after(() => notifyStudioAccountDeleted(notice).catch((error) => console.warn("[mobile] delete notice", error)));
  return json({ ok: true });
}

export async function POST(request: NextRequest, { params }: Ctx) {
  const path = (await params).path;
  if (path.join("/") === "account/delete") return deleteOwnAccount(await readBody(request));
  const who = await gate();
  if (who instanceof NextResponse) return who;
  const body = await readBody(request);
  const route = path.join("/");
  const [section, id, verb] = path;

  if (route === "tickets") {
    return run(() =>
      createTicket(
        null,
        toFormData({
          project_id: str(body.projectId),
          category: str(body.category) || undefined,
          title: str(body.title),
          description: str(body.description),
        }),
      ),
    );
  }
  if (route === "tickets/uploads") {
    return run(() => requestTicketUploads(str(body.ticketId), fileList(body.files)));
  }
  if (route === "tickets/uploads/confirm") {
    return run(() => confirmTicketUploads(idList(body.ids), str(body.messageId)));
  }
  if (section === "tickets" && id) {
    const number = decodeURIComponent(id);
    if (verb === "reply") {
      return run(() =>
        replyToTicket(
          number,
          null,
          toFormData({ body: str(body.body), has_attachments: body.hasAttachments ? "1" : undefined }),
        ),
      );
    }
    if (verb === "resolve") return run(() => resolveTicket(number));
    if (verb === "reopen") return run(() => reopenTicket(number));
    if (verb === "read") return run(() => markTicketRead(number, "client"));
  }

  if (section === "updates" && id && verb === "feedback") {
    return run(() => submitUpdateFeedback(id, str(body.kind), str(body.body)));
  }
  if (section === "contracts" && id && verb === "accept") {
    return run(() => acceptContract(id, str(body.fullName)));
  }
  if (section === "projects" && id && verb === "uploads") {
    return run(() =>
      requestClientProjectUploads(id, fileList(body.files), str(body.label).trim() || null),
    );
  }
  if (route === "projects/uploads/confirm") {
    return run(() => confirmClientProjectUploads(idList(body.ids)));
  }

  if (route === "meetings/requests") {
    return run(() =>
      requestMeeting(
        null,
        toFormData({
          title: str(body.title),
          description: str(body.description),
          duration_minutes: String(Number(body.durationMinutes) || 30),
          time_zone: str(body.timeZone),
          slot: idList(body.slots),
        }),
      ),
    );
  }
  if (section === "meetings" && id === "requests" && verb) {
    const requestId = verb;
    if (path[3] === "cancel") return run(() => cancelMeetingRequest(requestId));
  }

  if (route === "company/contacts") {
    const contacts = Array.isArray(body.contacts) ? (body.contacts as Record<string, unknown>[]) : [];
    const people = Array.isArray(body.people) ? (body.people as Record<string, unknown>[]) : [];
    return run(
      () =>
        updateCompanyContacts(
          null,
          toFormData({
            contact_kind: contacts.map((item) => str(item.kind)),
            contact_value: contacts.map((item) => str(item.value)),
            contact_label: contacts.map((item) => str(item.label)),
            person_name: people.map((item) => str(item.name)),
            person_email: people.map((item) => str(item.email)),
            person_phone: people.map((item) => str(item.phone)),
            person_role: people.map((item) => str(item.role)),
          }),
        ),
      "Contacts saved. The studio sees the update right away.",
    );
  }

  if (route === "payment-methods") {
    return run(() =>
      savePortalPaymentMethod({
        token: str(body.token),
        paymentMethodId: str(body.paymentMethodId),
        holderName: str(body.holderName) || undefined,
      }),
    );
  }
  if (section === "payment-methods" && id && verb === "remove") {
    return run(() => removePaymentMethod(who.clientId, id));
  }

  return fail("Not found.", 404);
}
