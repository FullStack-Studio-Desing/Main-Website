import { asNumber, formatDate, formatUsd } from "@/lib/portal/format";
import { REPORTS_ENABLED } from "@/lib/portal/features";
import type {
  InvoiceRecord,
  PaymentRecord,
  ProjectContractRecord,
  ProjectTaskRecord,
  ProjectUpdateRecord,
  ReportRecord,
  TicketListItem,
} from "@/lib/portal/types";

/** How far back "new for you" items (contracts, reports) stay in the action center. */
const FRESH_DAYS = 14;
const FEED_LIMIT = 12;

export type AttentionTone = "urgent" | "action" | "info";

export type AttentionItem = {
  id: string;
  tone: AttentionTone;
  title: string;
  detail: string;
  href: string;
  cta: string;
};

export type FeedKind = "update" | "invoice" | "payment" | "ticket" | "report" | "contract";

export type FeedItem = {
  id: string;
  kind: FeedKind;
  title: string;
  detail: string;
  href: string;
  /** ISO timestamp used for ordering. */
  at: string;
};

export type ContractListItem = ProjectContractRecord & { project_name: string };

export type BlockedTask = Pick<ProjectTaskRecord, "id" | "project_id" | "title" | "updated_at"> & {
  project_name: string;
};

export type ActivityInputs = {
  today: string;
  invoices: InvoiceRecord[];
  payments: PaymentRecord[];
  reports: ReportRecord[];
  tickets: TicketListItem[];
  updates: (ProjectUpdateRecord & { project_name?: string })[];
  contracts: ContractListItem[];
  blockedTasks: BlockedTask[];
  nextMeeting?: { title: string; start: string; joinUrl: string | null } | null;
};

function daysAgoISO(today: string, days: number) {
  const date = new Date(`${today}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString().slice(0, 10);
}

const toneRank: Record<AttentionTone, number> = { urgent: 0, action: 1, info: 2 };

export function buildAttention(input: ActivityInputs): AttentionItem[] {
  const items: AttentionItem[] = [];
  const freshSince = daysAgoISO(input.today, FRESH_DAYS);

  for (const invoice of input.invoices) {
    if (invoice.status !== "sent" && invoice.status !== "failed") continue;
    const overdue = Boolean(invoice.due_on && invoice.due_on < input.today);
    const failed = invoice.status === "failed";
    items.push({
      id: `invoice-${invoice.id}`,
      tone: overdue || failed ? "urgent" : "action",
      title: failed
        ? `Payment failed on ${invoice.number}`
        : `${formatUsd(asNumber(invoice.amount))} due on ${invoice.number}`,
      detail: invoice.due_on
        ? `${overdue ? "Was due" : "Due"} ${formatDate(invoice.due_on)} · ${invoice.title}`
        : invoice.title,
      href: `/portal/invoices/${invoice.id}`,
      cta: "Pay invoice",
    });
  }

  for (const ticket of input.tickets) {
    if (ticket.status !== "awaiting_client") continue;
    items.push({
      id: `ticket-${ticket.id}`,
      tone: "action",
      title: `The studio is waiting on you: ${ticket.title}`,
      detail: `${ticket.number}${ticket.project_name ? ` · ${ticket.project_name}` : ""}`,
      href: `/portal/tickets/${ticket.number}`,
      cta: "Reply",
    });
  }

  if (input.nextMeeting) {
    items.push({
      id: "meeting-next",
      tone: "info",
      title: `Upcoming meeting: ${input.nextMeeting.title}`,
      detail: formatMeetingTime(input.nextMeeting.start),
      href: "/portal/meetings",
      cta: input.nextMeeting.joinUrl ? "Details" : "View",
    });
  }

  for (const task of input.blockedTasks) {
    items.push({
      id: `task-${task.id}`,
      tone: "info",
      title: `Blocked: ${task.title}`,
      detail: `${task.project_name} · check the project or open a ticket if you can help`,
      href: `/portal/projects/${task.project_id}#tasks`,
      cta: "Open project",
    });
  }

  for (const contract of input.contracts) {
    if (contract.uploaded_by_role === "client") continue;
    if (contract.requires_acceptance && contract.acceptances.length === 0) {
      items.push({
        id: `accept-${contract.id}`,
        tone: "action",
        title: `Please review and accept: ${contract.label || contract.file_name}`,
        detail: contract.project_name,
        href: `/portal/projects/${contract.project_id}#contracts`,
        cta: "Review",
      });
      continue;
    }
    if (contract.created_at.slice(0, 10) < freshSince) continue;
    items.push({
      id: `contract-${contract.id}`,
      tone: "info",
      title: `New document: ${contract.label || contract.file_name}`,
      detail: `Shared on ${contract.project_name} · ${formatDate(contract.created_at.slice(0, 10))}`,
      href: `/portal/projects/${contract.project_id}#contracts`,
      cta: "Review",
    });
  }

  for (const report of REPORTS_ENABLED ? input.reports : []) {
    const published = report.published_at?.slice(0, 10);
    if (!published || published < freshSince) continue;
    items.push({
      id: `report-${report.id}`,
      tone: "info",
      title: `New report: ${report.title}`,
      detail: report.period_label,
      href: `/portal/reports/${report.id}`,
      cta: "Read",
    });
  }

  return items.sort((a, b) => toneRank[a.tone] - toneRank[b.tone]);
}

export function buildFeed(input: ActivityInputs): FeedItem[] {
  const feed: FeedItem[] = [];

  for (const update of input.updates) {
    feed.push({
      id: `update-${update.id}`,
      kind: "update",
      title: updateTitle(update.kind),
      detail: `${update.project_name ? `${update.project_name}: ` : ""}${firstLine(update.body)}`,
      href: `/portal/projects/${update.project_id}#updates`,
      at: update.created_at,
    });
  }

  for (const invoice of input.invoices) {
    const at = invoice.sent_at ?? invoice.created_at;
    feed.push({
      id: `invoice-${invoice.id}`,
      kind: "invoice",
      title: `Invoice ${invoice.number} issued`,
      detail: `${formatUsd(asNumber(invoice.amount))} · ${invoice.title}`,
      href: `/portal/invoices/${invoice.id}`,
      at,
    });
  }

  for (const payment of input.payments) {
    if (payment.status === "pending") continue;
    const refunded = payment.status === "refunded" || payment.status === "partially_refunded";
    feed.push({
      id: `payment-${payment.id}`,
      kind: "payment",
      title:
        payment.status === "failed"
          ? "Payment failed"
          : refunded
            ? "Payment refunded"
            : "Payment received",
      detail: `${formatUsd(asNumber(payment.amount))}${payment.period_label ? ` · ${payment.period_label}` : ""}`,
      href: "/portal/payments#history",
      at: payment.paid_on ? `${payment.paid_on}T12:00:00Z` : payment.created_at,
    });
  }

  for (const ticket of input.tickets) {
    if (ticket.resolved_at && (ticket.status === "resolved" || ticket.status === "closed")) {
      feed.push({
        id: `ticket-resolved-${ticket.id}`,
        kind: "ticket",
        title: `Ticket ${ticket.number} resolved`,
        detail: ticket.title,
        href: `/portal/tickets/${ticket.number}`,
        at: ticket.resolved_at,
      });
    } else if (ticket.unread) {
      feed.push({
        id: `ticket-reply-${ticket.id}`,
        kind: "ticket",
        title: `New studio reply on ${ticket.number}`,
        detail: ticket.title,
        href: `/portal/tickets/${ticket.number}`,
        at: ticket.last_message_at,
      });
    }
  }

  for (const report of REPORTS_ENABLED ? input.reports : []) {
    if (!report.published_at) continue;
    feed.push({
      id: `report-${report.id}`,
      kind: "report",
      title: "Report published",
      detail: `${report.title} · ${report.period_label}`,
      href: `/portal/reports/${report.id}`,
      at: report.published_at,
    });
  }

  for (const contract of input.contracts) {
    feed.push({
      id: `contract-${contract.id}`,
      kind: "contract",
      title: contract.uploaded_by_role === "client" ? "You shared a file" : "Document shared",
      detail: `${contract.label || contract.file_name} · ${contract.project_name}`,
      href: `/portal/projects/${contract.project_id}#contracts`,
      at: contract.created_at,
    });
  }

  return feed.sort((a, b) => b.at.localeCompare(a.at)).slice(0, FEED_LIMIT);
}

function updateTitle(kind: ProjectUpdateRecord["kind"]) {
  if (kind === "milestone") return "Milestone reached";
  if (kind === "delivery") return "New delivery";
  if (kind === "blocker") return "Blocker reported";
  return "Project update";
}

function firstLine(body: string) {
  const line = body.split("\n").find((part) => part.trim()) ?? "";
  return line.length > 120 ? `${line.slice(0, 117)}…` : line;
}

export function formatMeetingTime(iso: string, allDay = false) {
  if (allDay) return formatDate(iso.slice(0, 10));
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/New_York",
    timeZoneName: "short",
  }).format(new Date(iso));
}
