import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { CreditCard, FileText, FolderKanban, FolderPlus, LifeBuoy, Plus, Wallet } from "lucide-react";
import { Blocked, PreviewNote, QueryError } from "@/components/studio/Blocked";
import {
  GoogleCalendarCard,
  type CalendarCardState,
} from "@/components/studio/GoogleCalendarCard";
import { ListCard, StatusBadge, ToneBadge, ToneIcon, isOverdue } from "@/components/studio/ui";
import { MiniBars } from "@/components/studio/Charts";
import {
  ActionCard,
  BandPill,
  BigNumber,
  HeroRow,
  HeroShell,
  HeroTitle,
  HomeBand,
  ListRow,
  MiniMetric,
  plural,
  type ActionTone,
} from "@/components/studio/home";
import { statusTone } from "@/components/studio/portal/tones";
import { formatDate, formatUsd, todayISO } from "@/lib/portal/format";
import { listClients, listInvoices, listPayments, listProjects } from "@/lib/portal/queries";
import {
  sampleDirectory,
  sampleInvoices,
  samplePayments,
  sampleProjects,
  showPreview,
} from "@/lib/portal/sample";
import { listAdminTickets, ticketCounts } from "@/lib/portal/ticket-queries";
import { listAdminMeetingRequests } from "@/lib/portal/meeting-queries";
import { MeetingRequestsCard } from "@/components/studio/MeetingRequestsCard";
import { AddClientTaskDialog } from "@/components/studio/AddClientTaskDialog";
import { sampleAdminTickets, sampleTicketCounts } from "@/lib/portal/ticket-sample";
import { requireAdmin } from "@/lib/portal/session";
import type {
  ClientListItem,
  DirectoryStats,
  InvoiceListItem,
  PaymentListItem,
  ProjectListItem,
  MeetingRequestRecord,
  TicketListItem,
} from "@/lib/portal/types";
import { ticketWaitingLabel } from "@/components/studio/ticket/waiting-label";
import {
  calendarGridRange,
  calendarListRange,
  calendarWeekRange,
  formatCalendarMonthKey,
  parseCalendarMonth,
  parseCalendarView,
  parseCalendarWeekStart,
  type CalendarView,
} from "@/lib/portal/calendar-grid";
import {
  isGoogleCalendarConfigured,
  listUpcomingGoogleEvents,
} from "@/server/google/calendar";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "CRM · FullStack Studio",
};

const DUE_SOON_DAYS = 14;

type PageProps = {
  searchParams?: Promise<{
    calendar?: string;
    reason?: string;
    cal?: string;
    calWeek?: string;
    calView?: string;
  }>;
};

export default async function AdminOverviewPage({ searchParams }: PageProps) {
  const session = await requireAdmin();
  const params = searchParams ? await searchParams : {};
  const month = parseCalendarMonth(params.cal);
  const monthKey = formatCalendarMonthKey(month.year, month.month);
  const weekKey = parseCalendarWeekStart(params.calWeek);
  const calendarView = parseCalendarView(params.calView);
  const calendarNotice =
    params.calendar === "connected"
      ? "connected"
      : params.calendar === "error"
        ? `error:${params.reason || "unknown"}`
        : null;

  if (session.kind !== "ready") {
    if (session.kind === "unconfigured" && showPreview()) {
      const sample = sampleDirectory();
      const previewCounts = sampleTicketCounts();
      const openTickets = sampleAdminTickets()
        .filter(
          (ticket: TicketListItem) =>
            ticket.status === "open" || ticket.status === "awaiting_studio",
        )
        .sort(sortOpenTickets)
        .slice(0, 8);
      return (
        <>
          <Blocked session={session} />
          <PreviewNote />
          <div className="mt-6">
            <Overview
              adminName="Diego"
              stats={sample.stats}
              clients={sample.clients}
              payments={samplePayments()}
              projects={sampleProjects()}
              invoices={sampleInvoices()}
              ticketInbox={previewCounts.open + previewCounts.awaitingStudio}
              ticketAwaitingStudio={previewCounts.awaitingStudio}
              openTickets={openTickets}
              calendar={{ status: "not_configured" }}
              calendarMonthKey={monthKey}
              calendarWeekKey={weekKey}
              calendarView={calendarView}
            />
          </div>
        </>
      );
    }
    return <Blocked session={session} />;
  }

  const [
    clientsResult,
    paymentsResult,
    projectsResult,
    invoicesResult,
    countsResult,
    ticketsResult,
    calendarResult,
    meetingRequests,
  ] = await Promise.all([
    listClients(),
    listPayments(),
    listProjects(),
    listInvoices(),
    ticketCounts({}),
    listAdminTickets({ status: "open_inbox", limit: 50 }),
    loadCalendarState(session.userId, calendarView, month.year, month.month, weekKey),
    listAdminMeetingRequests(),
  ]);
  if (!clientsResult.ok) return <QueryError reason={clientsResult.reason} />;
  if (!paymentsResult.ok) return <QueryError reason={paymentsResult.reason} />;

  const ticketsReady = countsResult.ok && ticketsResult.ok;
  const ticketInbox = countsResult.ok
    ? countsResult.data.open + countsResult.data.awaitingStudio
    : 0;
  const ticketAwaitingStudio = countsResult.ok ? countsResult.data.awaitingStudio : 0;
  const openTickets = ticketsResult.ok
    ? [...ticketsResult.data].sort(sortOpenTickets).slice(0, 8)
    : [];

  return (
    <Overview
      adminName={session.profile.full_name}
      stats={clientsResult.data.stats}
      clients={clientsResult.data.clients}
      payments={paymentsResult.data}
      projects={projectsResult.ok ? projectsResult.data : []}
      projectsPending={!projectsResult.ok}
      invoices={invoicesResult.ok ? invoicesResult.data : []}
      invoicesPending={!invoicesResult.ok}
      ticketInbox={ticketInbox}
      ticketAwaitingStudio={ticketAwaitingStudio}
      openTickets={openTickets}
      ticketsPending={!ticketsReady}
      calendar={calendarResult}
      meetingRequests={meetingRequests.requests}
      calendarNotice={calendarNotice}
      calendarMonthKey={monthKey}
      calendarWeekKey={weekKey}
      calendarView={calendarView}
    />
  );
}

async function loadCalendarState(
  userId: string,
  view: CalendarView,
  year: number,
  month: number,
  weekKey: string,
): Promise<CalendarCardState> {
  if (!isGoogleCalendarConfigured()) return { status: "not_configured" };
  const range =
    view === "week"
      ? calendarWeekRange(weekKey)
      : view === "list"
        ? calendarListRange(45)
        : calendarGridRange(year, month);
  const result = await listUpcomingGoogleEvents(userId, {
    timeMin: range.timeMin,
    timeMax: range.timeMax,
    max: view === "list" ? 100 : 150,
  });
  if (result.ok) {
    return {
      status: "connected",
      googleEmail: result.connection.googleEmail,
      events: result.events,
    };
  }
  if (result.reason === "not_connected") return { status: "not_connected" };
  if (result.reason === "not_configured") return { status: "not_configured" };
  if (result.reason === "schema") return { status: "schema" };
  return { status: "error", message: result.message };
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

function Overview({
  stats,
  clients,
  payments,
  projects,
  invoices,
  projectsPending = false,
  invoicesPending = false,
  ticketInbox = 0,
  ticketAwaitingStudio = 0,
  openTickets = [],
  ticketsPending = false,
  calendar,
  meetingRequests = [],
  calendarNotice = null,
  calendarMonthKey,
  calendarWeekKey,
  calendarView = "week",
  adminName,
}: {
  adminName?: string | null;
  stats: DirectoryStats;
  clients: ClientListItem[];
  payments: PaymentListItem[];
  projects: ProjectListItem[];
  invoices: InvoiceListItem[];
  projectsPending?: boolean;
  invoicesPending?: boolean;
  ticketInbox?: number;
  ticketAwaitingStudio?: number;
  openTickets?: TicketListItem[];
  ticketsPending?: boolean;
  calendar: CalendarCardState;
  meetingRequests?: MeetingRequestRecord[];
  calendarNotice?: string | null;
  calendarMonthKey: string;
  calendarWeekKey: string;
  calendarView?: CalendarView;
}) {
  const today = todayISO();
  const recentPayments = payments.slice(0, 6);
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
        daysBetween(today, project.due_on) <= DUE_SOON_DAYS
    )
    .sort((a, b) => a.due_on!.localeCompare(b.due_on!));

  const overdueProjects = dueSoon.filter((project) => isOverdue(project, today));
  const lateInvoices = unpaid.filter((invoice) => invoice.due_on && invoice.due_on < today);
  const needsReply = openTickets.filter((ticket) => ticket.status === "awaiting_studio");
  const firstName = adminName?.trim().split(/\s+/)[0] || "there";

  const actions: { id: string; tone: ActionTone; title: string; detail: string; cta: string; href: string }[] = [];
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
  if (meetingRequests.length > 0) {
    actions.push({
      id: "meetings",
      tone: "action",
      title: `${plural(meetingRequests.length, "meeting request")} to answer`,
      detail: `${meetingRequests[0].title} · ${meetingRequests[0].requester_name ?? meetingRequests[0].requester_email}`,
      cta: "Approve or decline",
      href: "#meeting-requests",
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

  return (
    <div className="space-y-4 pb-4">
      <div>
        <HomeBand
          greeting={`Hey ${firstName},`}
          headline={
            actions.length
              ? `${plural(actions.length, "thing")} need${actions.length === 1 ? "s" : ""} you`
              : "You are all set"
          }
          subtitle={`${plural(stats.active, "active client")} · ${formatUsd(stats.collected)} collected in ${stats.monthLabel}`}
          actions={
            <>
              <AddClientTaskDialog
                clients={clients
                  .filter((client) => client.status !== "archived")
                  .map((client) => ({ id: client.id, name: client.company_name }))
                  .sort((a, b) => a.name.localeCompare(b.name))}
                projects={projects
                  .filter((project) => project.status !== "completed" && project.status !== "cancelled")
                  .map((project) => ({ id: project.id, name: project.name, client_id: project.client_id }))}
              />
              <BandPill href="/admin/projects#new" icon={<FolderPlus />} label="New project" />
              <BandPill href="/admin/clients/new" icon={<Plus />} label="Add client" />
            </>
          }
        />

        <HeroRow>
          <HeroShell href="/admin/payments">
            <HeroTitle icon={Wallet} tone="emerald" title="Revenue." />
            <BigNumber value={formatUsd(stats.collected).replace(/\.00$/, "")} unit={`in ${stats.monthLabel}`} />
            <MiniBars data={monthlyCollected(payments, today)} color="#10b981" height={44} />
            <div className="flex justify-between gap-3">
              <MiniMetric label="Outstanding" value={invoicesPending ? "—" : formatUsd(outstanding).replace(/\.00$/, "")} />
              <MiniMetric label="Unpaid" value={invoicesPending ? "—" : String(unpaid.length)} />
              <MiniMetric label="Clients" value={`${stats.active} / ${clients.length}`} />
            </div>
          </HeroShell>

          <HeroShell href="/admin/tickets">
            <HeroTitle
              icon={LifeBuoy}
              tone="violet"
              title="Support inbox."
              right={
                ticketsPending ? null : (
                  <ToneBadge
                    tone={ticketAwaitingStudio ? "amber" : "emerald"}
                    label={ticketAwaitingStudio ? "Your move" : "All answered"}
                  />
                )
              }
            />
            <BigNumber value={ticketsPending ? "—" : String(ticketInbox)} unit="open" />
            <p className={cn("text-sm font-bold", ticketAwaitingStudio ? "text-amber-600 dark:text-amber-400" : "text-emerald-600 dark:text-emerald-400")}>
              {ticketsPending
                ? "Support tickets not installed"
                : ticketAwaitingStudio
                  ? `${plural(ticketAwaitingStudio, "client")} waiting on a reply`
                  : "Nobody is waiting on the studio"}
            </p>
            <div className="flex justify-between gap-3">
              <MiniMetric label="Need a reply" value={ticketsPending ? "—" : String(ticketAwaitingStudio)} />
              <MiniMetric label="Not started" value={ticketsPending ? "—" : String(Math.max(0, ticketInbox - ticketAwaitingStudio))} />
              <MiniMetric
                label="Oldest wait"
                value={needsReply[0] ? ticketWaitingLabel(needsReply[0].last_message_at) : "—"}
              />
            </div>
          </HeroShell>

          <HeroShell href="/admin/projects">
            <HeroTitle
              icon={FolderKanban}
              tone={overdueProjects.length ? "rose" : "sky"}
              title="Projects."
              right={overdueProjects.length ? <ToneBadge tone="rose" label={`${overdueProjects.length} late`} /> : null}
            />
            <BigNumber value={projectsPending ? "—" : String(activeProjects.length)} unit="active" />
            <p className={cn("text-sm font-bold", overdueProjects.length ? "text-destructive" : "text-sky-600 dark:text-sky-400")}>
              {projectsPending
                ? "Projects table not installed"
                : dueSoon[0]
                  ? `${dueSoon[0].name}: ${dueLabel(daysBetween(today, dueSoon[0].due_on!)).toLowerCase()}`
                  : `Nothing due in the next ${DUE_SOON_DAYS} days`}
            </p>
            <div className="flex justify-between gap-3">
              <MiniMetric label="Planning" value={projectsPending ? "—" : String(planningCount)} />
              <MiniMetric label={`Due in ${DUE_SOON_DAYS}d`} value={projectsPending ? "—" : String(dueSoon.length - overdueProjects.length)} />
              <MiniMetric label="Overdue" value={projectsPending ? "—" : String(overdueProjects.length)} />
            </div>
          </HeroShell>
        </HeroRow>
      </div>

      {actions.length ? (
        <div
          className={cn(
            "grid gap-3",
            actions.length > 1 && "md:grid-cols-2",
            actions.length === 3 && "xl:grid-cols-3",
            actions.length === 4 && "xl:grid-cols-4",
          )}
        >
          {actions.map((item) => (
            <ActionCard key={item.id} tone={item.tone} title={item.title} detail={item.detail} cta={item.cta} href={item.href} />
          ))}
        </div>
      ) : null}

      <MeetingRequestsCard requests={meetingRequests} />

      <GoogleCalendarCard
        state={calendar}
        notice={calendarNotice}
        monthKey={calendarMonthKey}
        weekKey={calendarWeekKey}
        view={calendarView}
      />

      {/* Fixed 2×2: same height cards, long lists scroll inside. */}
      <div className="grid gap-4 lg:grid-cols-2">
        <DashCard title="Open tickets" count={ticketsPending ? undefined : openTickets.length} href="/admin/tickets">
          {ticketsPending ? (
            <p className="px-5 pb-5 text-sm text-muted-foreground">
              Run the support tickets migration in Supabase to enable the inbox.
            </p>
          ) : openTickets.length === 0 ? (
            <ListEmpty icon={<LifeBuoy />}>Inbox is clear.</ListEmpty>
          ) : (
            <ul className="pb-2">
              {openTickets.slice(0, 6).map((ticket) => {
                const waiting = ticket.status === "awaiting_studio";
                const waitLabel = waiting
                  ? ticketWaitingLabel(ticket.last_message_at)
                  : formatDate(ticket.last_message_at.slice(0, 10));
                return (
                  <li key={ticket.id}>
                    <ListRow
                      href={`/admin/tickets/${ticket.number}`}
                      leading={<ToneIcon icon={<LifeBuoy />} tone={waiting ? "violet" : "slate"} />}
                      title={ticket.title}
                      detail={`${ticket.number}${ticket.company_name ? ` · ${ticket.company_name}` : ""}`}
                      trailing={
                        <>
                          <StatusBadge status={ticket.status} />
                          <span
                            className={cn(
                              "text-xs",
                              waiting && waitLabel.includes("day") ? "font-semibold text-destructive" : "text-muted-foreground",
                            )}
                          >
                            {waitLabel}
                          </span>
                        </>
                      }
                    />
                  </li>
                );
              })}
            </ul>
          )}
        </DashCard>

        <DashCard title="Recent payments" href="/admin/payments#history">
          {recentPayments.length === 0 ? (
            <ListEmpty icon={<CreditCard />}>No payments yet.</ListEmpty>
          ) : (
            <ul className="pb-2">
              {recentPayments.map((payment) => (
                <li key={payment.id}>
                  <ListRow
                    href={`/admin/clients/${payment.client_id}#payments`}
                    leading={<ToneIcon icon={<CreditCard />} tone={statusTone[payment.status] ?? "slate"} />}
                    title={payment.company_name}
                    detail={`${payment.paid_on ? formatDate(payment.paid_on) : "No date"}${payment.period_label ? ` · ${payment.period_label}` : ""}`}
                    trailing={
                      <>
                        <span className="text-sm font-semibold tabular-nums">{formatUsd(payment.amount)}</span>
                        <StatusBadge status={payment.status} />
                      </>
                    }
                  />
                </li>
              ))}
            </ul>
          )}
        </DashCard>

        <DashCard title="Unpaid invoices" count={invoicesPending ? undefined : unpaid.length} href="/admin/payments#invoices">
          {invoicesPending ? (
            <p className="px-5 pb-5 text-sm text-muted-foreground">
              Run the billing migration in Supabase to enable invoices.
            </p>
          ) : unpaid.length === 0 ? (
            <ListEmpty icon={<FileText />}>Nothing outstanding.</ListEmpty>
          ) : (
            <ul className="pb-2">
              {unpaid.slice(0, 6).map((invoice) => {
                const late = Boolean(invoice.due_on && invoice.due_on < today);
                return (
                  <li key={invoice.id}>
                    <ListRow
                      href={`/admin/invoices/${invoice.id}`}
                      leading={<ToneIcon icon={<FileText />} tone={late ? "rose" : "amber"} />}
                      title={invoice.company_name}
                      detail={invoice.number}
                      trailing={
                        <>
                          <span className="text-sm font-semibold tabular-nums">{formatUsd(invoice.amount)}</span>
                          <span className={cn("text-xs", late ? "font-semibold text-destructive" : "text-muted-foreground")}>
                            {invoice.due_on ? `Due ${formatDate(invoice.due_on)}` : "No due date"}
                          </span>
                        </>
                      }
                    />
                  </li>
                );
              })}
            </ul>
          )}
        </DashCard>

        <DashCard title="Projects due soon" count={projectsPending ? undefined : dueSoon.length} href="/admin/projects">
          {projectsPending ? (
            <p className="px-5 pb-5 text-sm text-muted-foreground">
              Run the CRM projects migration in Supabase to enable projects.
            </p>
          ) : dueSoon.length === 0 ? (
            <ListEmpty icon={<FolderKanban />}>Nothing due in the next two weeks.</ListEmpty>
          ) : (
            <ul className="pb-2">
              {dueSoon.slice(0, 6).map((project) => {
                const overdue = isOverdue(project, today);
                return (
                  <li key={project.id}>
                    <ListRow
                      href={`/admin/projects/${project.id}`}
                      leading={<ToneIcon icon={<FolderKanban />} tone={overdue ? "rose" : statusTone[project.status] ?? "slate"} />}
                      title={project.name}
                      detail={project.company_name}
                      trailing={
                        <>
                          <StatusBadge status={project.status} />
                          <span className={cn("text-xs", overdue ? "font-semibold text-destructive" : "text-muted-foreground")}>
                            {dueLabel(daysBetween(today, project.due_on!))}
                          </span>
                        </>
                      }
                    />
                  </li>
                );
              })}
            </ul>
          )}
        </DashCard>
      </div>
    </div>
  );
}

/** Dashboard list card: one fixed height on desktop so the 2×2 grid lines up; the list scrolls inside. */
function DashCard({ title, count, href, children }: { title: string; count?: number; href: string; children: ReactNode }) {
  return (
    <ListCard title={count ? `${title} · ${count}` : title} href={href} className="flex flex-col lg:h-[22rem]">
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto [scrollbar-width:thin]">{children}</div>
    </ListCard>
  );
}

/** Centered empty state that fills the card. */
function ListEmpty({ icon, children }: { icon: ReactNode; children: string }) {
  return (
    <div className="flex min-h-36 flex-1 flex-col items-center justify-center gap-2 px-5 pb-6 text-center text-sm text-muted-foreground">
      <span className="flex size-10 items-center justify-center rounded-full bg-muted [&>svg]:size-5">{icon}</span>
      {children}
    </div>
  );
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
  return keys.map((key) => totals.get(key)!);
}
