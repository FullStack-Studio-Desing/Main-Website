import { adminGate, fail, json } from "@/lib/mobile/admin-http";
import { formatUsd, todayISO } from "@/lib/portal/format";
import { listClients, listInvoices, listPayments, listProjects } from "@/lib/portal/queries";
import { listAdminTickets, ticketCounts } from "@/lib/portal/ticket-queries";
import { listAdminMeetingRequests } from "@/lib/portal/meeting-queries";
import { ticketWaitingLabel } from "@/components/studio/ticket/waiting-label";
import type { PaymentListItem, ProjectListItem, TicketListItem } from "@/lib/portal/types";

export const dynamic = "force-dynamic";

const DUE_SOON_DAYS = 14;

/**
 * The studio dashboard (/admin) in one payload: hero numbers, "needs you" actions, meeting
 * requests, and the four lists (Add a task loads its options from home/task-options). Same queries and
 * the same rules as src/app/admin/page.tsx; the Google Calendar card lives in the Calendar tab.
 */
export async function GET() {
  const who = await adminGate();
  if (who instanceof Response) return who;

  const [clientsResult, paymentsResult, projectsResult, invoicesResult, countsResult, ticketsResult, meetingRequests] =
    await Promise.all([
      listClients(),
      listPayments(),
      listProjects(),
      listInvoices(),
      ticketCounts({}),
      listAdminTickets({ status: "open_inbox", limit: 50 }),
      listAdminMeetingRequests(),
    ]);
  if (!clientsResult.ok) return fail("The client directory could not be loaded.", 500);
  if (!paymentsResult.ok) return fail("Payments could not be loaded.", 500);

  const today = todayISO();
  const { stats, clients } = clientsResult.data;
  const payments = paymentsResult.data;
  const projects = projectsResult.ok ? projectsResult.data : [];
  const invoices = invoicesResult.ok ? invoicesResult.data : [];
  const projectsPending = !projectsResult.ok;
  const invoicesPending = !invoicesResult.ok;
  const ticketsPending = !(countsResult.ok && ticketsResult.ok);
  const ticketInbox = countsResult.ok ? countsResult.data.open + countsResult.data.awaitingStudio : 0;
  const ticketAwaitingStudio = countsResult.ok ? countsResult.data.awaitingStudio : 0;
  const openTickets = ticketsResult.ok ? [...ticketsResult.data].sort(sortOpenTickets).slice(0, 8) : [];
  const requests = meetingRequests.requests;

  const unpaid = invoices
    .filter((invoice) => invoice.status === "sent" || invoice.status === "failed")
    .sort((a, b) => (a.due_on ?? "9999").localeCompare(b.due_on ?? "9999"));
  const outstanding = unpaid.reduce((sum, invoice) => sum + invoice.amount, 0);
  const activeProjects = projects.filter((project) => project.status === "active");
  const planningCount = projects.filter((project) => project.status === "planning").length;
  const dueSoon = projects
    .filter(
      (project) =>
        project.due_on &&
        ["planning", "active", "paused"].includes(project.status) &&
        daysBetween(today, project.due_on) <= DUE_SOON_DAYS,
    )
    .sort((a, b) => a.due_on!.localeCompare(b.due_on!));
  const overdueProjects = dueSoon.filter((project) => isOverdue(project, today));
  const lateInvoices = unpaid.filter((invoice) => invoice.due_on && invoice.due_on < today);
  const needsReply = openTickets.filter((ticket) => ticket.status === "awaiting_studio");

  const actions: { id: string; tone: "urgent" | "action"; title: string; detail: string; cta: string; href: string }[] = [];
  if (!ticketsPending && ticketAwaitingStudio > 0) {
    const oldest = needsReply[0];
    actions.push({
      id: "tickets",
      tone: oldest && ticketWaitingLabel(oldest.last_message_at).includes("day") ? "urgent" : "action",
      title: `${plural(ticketAwaitingStudio, "ticket")} need${ticketAwaitingStudio === 1 ? "s" : ""} a reply`,
      detail: oldest
        ? `Oldest: ${oldest.title}${oldest.company_name ? ` · ${oldest.company_name}` : ""} · ${ticketWaitingLabel(oldest.last_message_at)}`
        : "Clients are waiting on the studio.",
      cta: oldest && ticketAwaitingStudio === 1 ? `Reply to ${oldest.number}` : "Open the inbox",
      href: oldest && ticketAwaitingStudio === 1 ? `/admin/tickets/${oldest.number}` : "/admin/tickets",
    });
  }
  if (requests.length > 0) {
    actions.push({
      id: "meetings",
      tone: "action",
      title: `${plural(requests.length, "meeting request")} to answer`,
      detail: `${requests[0].title} · ${requests[0].requester_name ?? requests[0].requester_email}`,
      cta: "Approve or decline",
      href: "/admin#meeting-requests",
    });
  }
  if (lateInvoices.length > 0) {
    actions.push({
      id: "invoices",
      tone: "urgent",
      title: `${plural(lateInvoices.length, "invoice")} past due`,
      detail: `${formatUsd(lateInvoices.reduce((sum, invoice) => sum + invoice.amount, 0))} · oldest from ${lateInvoices[0].company_name}`,
      cta: "Follow up",
      href: "/admin/payments#invoices",
    });
  }
  if (overdueProjects.length > 0) {
    actions.push({
      id: "projects",
      tone: "urgent",
      title: `${plural(overdueProjects.length, "project")} past due`,
      detail: overdueProjects.map((project) => project.name).join(", "),
      cta: overdueProjects.length === 1 ? `Open ${overdueProjects[0].name}` : "Review projects",
      href: overdueProjects.length === 1 ? `/admin/projects/${overdueProjects[0].id}` : "/admin/projects",
    });
  }

  return json({
    adminName: who.fullName,
    today,
    revenue: {
      collected: stats.collected,
      monthLabel: stats.monthLabel,
      months: monthlyCollected(payments, today),
      outstanding: invoicesPending ? null : outstanding,
      unpaid: invoicesPending ? null : unpaid.length,
      activeClients: stats.active,
      totalClients: clients.length,
    },
    support: {
      ready: !ticketsPending,
      inbox: ticketInbox,
      awaitingStudio: ticketAwaitingStudio,
      notStarted: Math.max(0, ticketInbox - ticketAwaitingStudio),
      oldestWait: needsReply[0] ? ticketWaitingLabel(needsReply[0].last_message_at) : null,
    },
    projects: {
      ready: !projectsPending,
      active: activeProjects.length,
      planning: planningCount,
      dueSoon: dueSoon.length - overdueProjects.length,
      overdue: overdueProjects.length,
      dueSoonDays: DUE_SOON_DAYS,
      headline: dueSoon[0]
        ? `${dueSoon[0].name}: ${dueLabel(daysBetween(today, dueSoon[0].due_on!)).toLowerCase()}`
        : `Nothing due in the next ${DUE_SOON_DAYS} days`,
    },
    actions,
    meetingRequests: requests,
    openTickets: openTickets.slice(0, 6).map((ticket) => ({
      id: ticket.id,
      number: ticket.number,
      title: ticket.title,
      status: ticket.status,
      company_name: ticket.company_name ?? null,
      last_message_at: ticket.last_message_at,
      waitLabel: ticket.status === "awaiting_studio" ? ticketWaitingLabel(ticket.last_message_at) : null,
    })),
    ticketsReady: !ticketsPending,
    recentPayments: payments.slice(0, 6).map((payment) => ({
      id: payment.id,
      client_id: payment.client_id,
      company_name: payment.company_name,
      amount: payment.amount,
      status: payment.status,
      paid_on: payment.paid_on,
      period_label: payment.period_label,
    })),
    unpaidInvoices: unpaid.slice(0, 6).map((invoice) => ({
      id: invoice.id,
      number: invoice.number,
      company_name: invoice.company_name,
      amount: invoice.amount,
      due_on: invoice.due_on,
      late: Boolean(invoice.due_on && invoice.due_on < today),
    })),
    invoicesReady: !invoicesPending,
    dueSoon: dueSoon.slice(0, 6).map((project) => ({
      id: project.id,
      name: project.name,
      company_name: project.company_name,
      status: project.status,
      due_on: project.due_on,
      dueLabel: dueLabel(daysBetween(today, project.due_on!)),
      overdue: isOverdue(project, today),
    })),
    projectsReady: !projectsPending,
  });
}

function plural(count: number, noun: string) {
  return `${count} ${noun}${count === 1 ? "" : "s"}`;
}

function isOverdue(project: Pick<ProjectListItem, "status" | "due_on">, today: string) {
  return Boolean(project.due_on) && project.due_on! < today && project.status !== "completed" && project.status !== "cancelled";
}

/** Awaiting studio first, then oldest activity. */
function sortOpenTickets(a: TicketListItem, b: TicketListItem) {
  const aNeeds = a.status === "awaiting_studio" ? 0 : 1;
  const bNeeds = b.status === "awaiting_studio" ? 0 : 1;
  if (aNeeds !== bNeeds) return aNeeds - bNeeds;
  return a.last_message_at.localeCompare(b.last_message_at);
}

/** Whole days from `from` to `to`, both YYYY-MM-DD. */
function daysBetween(from: string, to: string) {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

function dueLabel(days: number) {
  if (days < 0) return `${-days} day${days === -1 ? "" : "s"} overdue`;
  if (days === 0) return "Due today";
  return `Due in ${days} day${days === 1 ? "" : "s"}`;
}

/** Paid totals for the last six months, oldest first, for the revenue bars. */
function monthlyCollected(payments: PaymentListItem[], today: string) {
  const [year, month] = today.split("-").map(Number);
  const keys = Array.from({ length: 6 }, (_, i) => {
    const date = new Date(Date.UTC(year, month - 1 - (5 - i), 1));
    return date.toISOString().slice(0, 7);
  });
  const totals = new Map(keys.map((key) => [key, 0]));
  for (const payment of payments) {
    if (payment.status !== "paid" && payment.status !== "partially_refunded") continue;
    const key = (payment.paid_on ?? payment.created_at).slice(0, 7);
    if (totals.has(key)) totals.set(key, totals.get(key)! + payment.amount - (payment.refunded_amount ?? 0));
  }
  return keys.map((key) => ({ month: key, amount: totals.get(key)! }));
}
