import "server-only";
import { asNumber, todayISO } from "@/lib/portal/format";
import type { QueryResult } from "@/lib/portal/queries";
import { getPortalHome } from "@/lib/portal/queries";
import { loadCompanyEmails } from "@/lib/portal/company-queries";
import {
  buildAttention,
  buildFeed,
  type AttentionItem,
  type FeedItem,
} from "@/lib/portal/portal-activity";
import {
  getClientProjectActivity,
  listClientBlockedTasks,
  listClientContracts,
  type ClientProjectActivity,
  type ProjectActivityItem,
} from "@/lib/portal/project-queries";
import { listClientTickets, ticketCounts } from "@/lib/portal/ticket-queries";
import { listClientMeetings } from "@/server/google/client-meetings";
import type { ClientRecord, InvoiceRecord, TicketListItem } from "@/lib/portal/types";

export type PortalOverview = {
  client: ClientRecord;
  amountDue: number;
  unpaidCount: number;
  oldestUnpaid: InvoiceRecord | null;
  activeProjects: number;
  openTasks: number;
  openTickets: number;
  awaitingYou: number;
  paidThisYear: number;
  refundedThisYear: number;
  projectProgress: ProjectActivityItem[];
  recentUpdates: ClientProjectActivity["updates"];
  attention: AttentionItem[];
  feed: FeedItem[];
  /** Every ticket for the client, newest activity first. */
  tickets: TicketListItem[];
};

const MEETING_LOOKAHEAD_DAYS = 2;

/** The next studio meeting in the lookahead window. Never fails the overview. */
async function nextMeeting(clientId: string, primaryEmail: string) {
  try {
    const emails = await loadCompanyEmails(clientId, primaryEmail);
    const meetings = await listClientMeetings(emails, {
      pastDays: 0,
      futureDays: MEETING_LOOKAHEAD_DAYS,
    });
    if (meetings.status !== "ok") return null;
    const next = meetings.upcoming[0];
    return next ? { title: next.title, start: next.start, joinUrl: next.joinUrl } : null;
  } catch (error) {
    console.error("[portal-overview] meetings", error);
    return null;
  }
}

function yearStartISO() {
  const year = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric" }).format(
    new Date(),
  );
  return `${year}-01-01`;
}

export async function getPortalOverview(clientId: string): Promise<QueryResult<PortalOverview | null>> {
  const [home, countsRes, activityRes, ticketsRes, contractsRes, blockedRes] = await Promise.all([
    getPortalHome(clientId),
    ticketCounts({ clientId }),
    getClientProjectActivity(clientId),
    listClientTickets(clientId),
    listClientContracts(clientId),
    listClientBlockedTasks(clientId),
  ]);

  if (!home.ok) return { ok: false, reason: home.reason };
  if (!home.data) return { ok: true, data: null };

  const { client, invoices, payments, projects, reports } = home.data;
  const meeting = await nextMeeting(clientId, client.email);
  const unpaid = invoices.filter((inv) => inv.status === "sent" || inv.status === "failed");
  const amountDue = unpaid.reduce((sum, inv) => sum + asNumber(inv.amount), 0);
  const today = todayISO();
  const sortedUnpaid = [...unpaid].sort((a, b) => {
    const ad = a.due_on ?? "9999-12-31";
    const bd = b.due_on ?? "9999-12-31";
    return ad.localeCompare(bd);
  });
  const oldestUnpaid = sortedUnpaid[0] ?? null;

  const yearStart = yearStartISO();
  let paidThisYear = 0;
  let refundedThisYear = 0;
  for (const payment of payments) {
    const paidOn = payment.paid_on ?? payment.created_at.slice(0, 10);
    if (paidOn < yearStart) continue;
    if (payment.status === "paid" || payment.status === "partially_refunded") {
      paidThisYear += asNumber(payment.amount) - asNumber(payment.refunded_amount ?? 0);
    }
    refundedThisYear += asNumber(payment.refunded_amount ?? 0);
  }

  const activeProjects = projects.filter((p) => p.status === "active" || p.status === "planning").length;
  const ticketStats = countsRes.ok
    ? countsRes.data
    : {
        open: 0,
        clientAwaitingYou: 0,
        awaitingStudio: 0,
        adminInbox: 0,
        clientUnread: 0,
        resolvedThisWeek: 0,
        awaitingClient: 0,
      };

  const activity = activityRes.ok ? activityRes.data : { projects: [], updates: [] };
  const openTasks = activity.projects.reduce((n, p) => n + p.tasks_open, 0);
  const activityInputs = {
    today,
    invoices,
    payments,
    reports,
    tickets: ticketsRes.ok ? ticketsRes.data : [],
    updates: activity.updates,
    contracts: contractsRes.ok ? contractsRes.data : [],
    blockedTasks: blockedRes.ok ? blockedRes.data : [],
    nextMeeting: meeting,
  };

  return {
    ok: true,
    data: {
      client,
      amountDue,
      unpaidCount: unpaid.length,
      oldestUnpaid: oldestUnpaid && oldestUnpaid.due_on && oldestUnpaid.due_on < today ? oldestUnpaid : sortedUnpaid[0] ?? null,
      activeProjects,
      openTasks,
      openTickets: ticketStats.open + ticketStats.awaitingStudio + ticketStats.clientAwaitingYou,
      awaitingYou: ticketStats.clientAwaitingYou,
      paidThisYear,
      refundedThisYear,
      projectProgress: activity.projects.slice(0, 3),
      recentUpdates: activity.updates.slice(0, 5),
      attention: buildAttention(activityInputs),
      feed: buildFeed(activityInputs),
      tickets: activityInputs.tickets,
    },
  };
}