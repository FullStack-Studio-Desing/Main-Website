import Link from "next/link";
import {
  BarChart3,
  Bell,
  CalendarDays,
  ChevronRight,
  CreditCard,
  FileSignature,
  FileText,
  FolderKanban,
  LifeBuoy,
  ListChecks,
  Megaphone,
  MessageSquareReply,
  Search,
  Sparkles,
  Users,
  type LucideIcon,
} from "lucide-react";
import { MiniBars, Sparkline } from "@/components/studio/Charts";
import {
  ActionCard,
  BAND,
  BandPill,
  BigNumber,
  Delta,
  HeroRow,
  HeroShell,
  HeroTitle,
  HomeBand,
  INK,
  MiniMetric,
  plural,
} from "@/components/studio/home";
import { relativeTime } from "@/components/studio/project/labels";
import { HeroCard, ListCard, QuickStat, StatusBadge, ToneIcon, heroStatus } from "@/components/studio/ui";
import { toneSolid, toneTextClass, type Tone } from "@/components/studio/portal/tones";
import { formatDate, formatUsd, todayISO } from "@/lib/portal/format";
import type { AttentionItem, FeedItem, FeedKind } from "@/lib/portal/portal-activity";
import type { PortalOverview } from "@/lib/portal/portal-overview";
import type { ProjectActivityItem } from "@/lib/portal/project-queries";
import type { TicketListItem } from "@/lib/portal/types";
import type { InsightsSnapshot } from "@/server/insights/sync";
import { cn } from "@/lib/utils";

const isBilling = (item: AttentionItem) =>
  item.href.startsWith("/portal/invoices") || item.href.startsWith("/portal/payments");
const isDone = (ticket: TicketListItem) => ticket.status === "resolved" || ticket.status === "closed";

/** Days from today to an ISO date (negative when past). */
function daysUntil(iso: string) {
  const today = Date.parse(`${todayISO()}T00:00:00Z`);
  return Math.round((Date.parse(`${iso.slice(0, 10)}T00:00:00Z`) - today) / 86_400_000);
}

function dueLabel(iso: string | null) {
  if (!iso) return "No due date";
  const days = daysUntil(iso);
  if (days < 0) return `${plural(-days, "day")} overdue`;
  if (days === 0) return "Due today";
  return `Due in ${plural(days, "day")}`;
}

function percentDone(project: ProjectActivityItem) {
  if (project.tasks_total === 0) return project.status === "completed" ? 100 : 0;
  return Math.round((project.tasks_done / project.tasks_total) * 100);
}

function compact(value: number) {
  return value >= 1000 ? `${(value / 1000).toFixed(value >= 10000 ? 0 : 1)}k` : String(value);
}

export function PortalOverviewDashboard({
  overview,
  insights,
}: {
  overview: PortalOverview;
  insights?: InsightsSnapshot | null;
}) {
  const { client } = overview;
  const firstName = (client.contact_name || client.company_name).split(" ")[0];
  // Billing stays out of the spotlight: work items up top, one quiet billing line at the end.
  const actions = overview.attention.filter((item) => !isBilling(item));
  const unread = overview.tickets.filter((ticket) => ticket.unread).length;
  const openTickets = overview.tickets.filter((ticket) => !isDone(ticket));
  const updates = overview.feed.filter((item) => item.kind !== "invoice" && item.kind !== "payment");
  const heroCount =
    overview.projectProgress.length +
    Number(Boolean(insights?.search)) +
    Number(Boolean(insights?.traffic)) +
    Number(Boolean(insights?.ads));

  return (
    <div className="pb-4">
      <HomeBand
        greeting={`Hey ${firstName},`}
        headline={
          actions.length
            ? `${plural(actions.length, "thing")} need${actions.length === 1 ? "s" : ""} you`
            : "You are all set"
        }
        subtitle={`${plural(overview.activeProjects, "active project")} · ${plural(overview.openTickets, "open ticket")}`}
        actions={
          <BandPill
            href="/portal/tickets"
            ariaLabel={unread ? plural(unread, "new reply") : "Open support"}
            icon={<Bell />}
            label={unread ? `${unread} new` : "Updates"}
          />
        }
      />

      <HeroRow>
        {overview.projectProgress.map((project) => (
          <ProjectHero key={project.id} project={project} />
        ))}
        {insights?.search ? <SearchHero data={insights.search} /> : null}
        {insights?.traffic ? <TrafficHero data={insights.traffic} /> : null}
        {insights?.ads ? <AdsHero data={insights.ads} /> : null}
        {heroCount === 0 ? (
          <HeroCard
            className="w-full md:col-span-2 xl:col-span-3"
            eyebrow="Your plan"
            status={client.status === "active" ? "Active" : client.status === "paused" ? "Paused" : "Archived"}
            statusColor={client.status === "active" ? heroStatus.good : heroStatus.warn}
            value={formatUsd(client.monthly_amount)}
            caption={`${client.plan_name} · per month${client.started_on ? ` · since ${formatDate(client.started_on)}` : ""}`}
          />
        ) : null}
      </HeroRow>

      <div className="mt-5 space-y-4">
        <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
          <QuickStat label="Open tickets" value={overview.openTickets} icon={<LifeBuoy />} tone="violet" href="/portal/tickets" />
          <QuickStat
            label="Awaiting you"
            value={overview.awaitingYou}
            icon={<MessageSquareReply />}
            tone={overview.awaitingYou ? "amber" : "emerald"}
            href="/portal/tickets"
          />
          <QuickStat label="Open tasks" value={overview.openTasks} icon={<ListChecks />} tone="sky" href="/portal/projects" />
        </div>

        {actions.length ? (
          <div className="grid gap-3 lg:grid-cols-3">
            {actions.slice(0, 3).map((item) => (
              <ActionCard key={item.id} tone={item.tone} title={item.title} detail={item.detail} cta={item.cta} href={item.href} />
            ))}
          </div>
        ) : null}

        <div className="grid items-start gap-4 lg:grid-cols-2">
          <TicketsCard tickets={openTickets} />
          <UpdatesCard items={updates} />
        </div>

        <PromoCard />

        {overview.unpaidCount ? <BillingLine count={overview.unpaidCount} amount={overview.amountDue} /> : null}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Hero cards

function ProjectHero({ project }: { project: ProjectActivityItem }) {
  const percent = percentDone(project);
  const late = Boolean(project.due_on && daysUntil(project.due_on) < 0 && project.status !== "completed");
  // Green while on track, like a usage meter; red only once the due date has passed.
  const tone: Tone = late ? "rose" : "emerald";
  return (
    <HeroShell href={`/portal/projects/${project.id}`}>
      <HeroTitle icon={FolderKanban} tone={tone} title={project.name} right={<StatusBadge status={project.status} />} />
      <div className={cn("h-1.5 overflow-hidden rounded-full", tone === "rose" ? "bg-rose-500/15" : "bg-emerald-500/15")}>
        <div className={cn("h-full", toneSolid[tone])} style={{ width: `${percent}%` }} />
      </div>
      <BigNumber value={`${percent}%`} unit={`/ ${plural(project.tasks_total, "task")}`} />
      <p className={cn("text-sm font-bold", late ? "text-destructive" : toneTextClass[tone])}>{dueLabel(project.due_on)}</p>
      <div className="flex justify-between gap-3">
        <MiniMetric label="Done" value={String(project.tasks_done)} />
        <MiniMetric label="Open" value={String(project.tasks_open)} />
        <MiniMetric label="Due date" value={project.due_on ? formatDate(project.due_on) : "—"} />
      </div>
    </HeroShell>
  );
}

function SearchHero({ data }: { data: NonNullable<InsightsSnapshot["search"]> }) {
  return (
    <HeroShell>
      <HeroTitle icon={Search} tone="sky" title="Google Search." right={<Delta value={data.clicksDelta} />} />
      <div className="flex items-end justify-between gap-2">
        <BigNumber value={data.clicks.toLocaleString("en-US")} unit="clicks" />
        <p className="mb-1 text-xs text-muted-foreground">{data.period}</p>
      </div>
      <Sparkline data={data.trend} color="#0ea5e9" />
      <div className="flex justify-between gap-3">
        <MiniMetric label="Impressions" value={compact(data.impressions)} />
        <MiniMetric label="CTR" value={`${(data.ctr * 100).toFixed(1)}%`} />
        <MiniMetric label="Avg. position" value={data.position.toFixed(1)} />
      </div>
    </HeroShell>
  );
}

function TrafficHero({ data }: { data: NonNullable<InsightsSnapshot["traffic"]> }) {
  return (
    <HeroShell>
      <HeroTitle icon={Users} tone="emerald" title="Website traffic." right={<Delta value={data.usersDelta} />} />
      <div className="flex items-end justify-between gap-2">
        <BigNumber value={data.users.toLocaleString("en-US")} unit="visitors" />
        <p className="mb-1 text-xs text-muted-foreground">{data.period}</p>
      </div>
      <Sparkline data={data.trend} color="#10b981" />
      <div className="flex justify-between gap-3">
        <MiniMetric label="Sessions" value={compact(data.sessions)} />
        <MiniMetric label="Key events" value={String(data.keyEvents)} />
        <MiniMetric label="Top source" value={data.topSource ?? "—"} />
      </div>
    </HeroShell>
  );
}

function AdsHero({ data }: { data: NonNullable<InsightsSnapshot["ads"]> }) {
  const usd = (value: number) => formatUsd(value).replace(/\.00$/, "");
  return (
    <HeroShell>
      <HeroTitle icon={Megaphone} tone="violet" title="Paid ads." right={<Delta value={data.leadsDelta} />} />
      <div className="flex items-end justify-between gap-2">
        <BigNumber value={String(data.leads)} unit="leads" />
        <p className="mb-1 text-xs text-muted-foreground">{data.period}</p>
      </div>
      <MiniBars data={data.trend} color="#8b5cf6" />
      <div className="flex justify-between gap-3">
        <MiniMetric label="Spend" value={usd(data.spend)} />
        <MiniMetric label="Cost / lead" value={usd(data.costPerLead)} />
        <MiniMetric label="Channels" value={data.platform} />
      </div>
    </HeroShell>
  );
}

// ---------------------------------------------------------------- Cards

function TicketsCard({ tickets }: { tickets: TicketListItem[] }) {
  // Your move first, then the most recently active.
  const shown = [...tickets]
    .sort(
      (a, b) =>
        Number(b.status === "awaiting_client") - Number(a.status === "awaiting_client") ||
        (b.last_message_at ?? "").localeCompare(a.last_message_at ?? ""),
    )
    .slice(0, 3);
  return (
    <ListCard title="Your tickets" href="/portal/tickets">
      {shown.length === 0 ? (
        <p className="px-5 py-2 text-sm text-muted-foreground">No open tickets. Ask the studio anything.</p>
      ) : (
        shown.map((ticket) => (
          <Link
            key={ticket.id}
            href={`/portal/tickets/${ticket.number}`}
            className="block space-y-1.5 px-5 py-3 transition-colors hover:bg-muted/60"
          >
            <span className="flex items-center justify-between gap-3">
              <StatusBadge status={ticket.status} />
              <span className="text-xs text-muted-foreground">{relativeTime(ticket.last_message_at ?? ticket.updated_at)}</span>
            </span>
            <span className="flex items-center gap-2">
              {ticket.unread ? <span aria-label="Unread" className="size-2 shrink-0 rounded-full bg-rose-500" /> : null}
              <span className={cn("truncate text-sm", ticket.unread ? "font-bold" : "font-semibold")}>{ticket.title}</span>
            </span>
          </Link>
        ))
      )}
      <div className="p-5 pt-2">
        <Link
          href="/portal/tickets/new"
          className="flex h-[42px] items-center justify-center rounded-[10px] bg-secondary text-[15px] font-semibold text-secondary-foreground transition-opacity hover:opacity-80"
        >
          Open a new ticket
        </Link>
      </div>
    </ListCard>
  );
}

const feedIcons: Record<FeedKind, LucideIcon> = {
  update: FolderKanban,
  invoice: FileText,
  payment: CreditCard,
  ticket: LifeBuoy,
  report: BarChart3,
  contract: FileSignature,
};

const feedTone: Record<FeedKind, Tone> = {
  update: "sky",
  invoice: "amber",
  payment: "emerald",
  ticket: "violet",
  report: "sky",
  contract: "rose",
};

/** Notification-style timeline of studio updates, replies, reports, and contracts. */
function UpdatesCard({ items }: { items: FeedItem[] }) {
  const shown = items.slice(0, 5);
  return (
    <ListCard title="Latest updates">
      {shown.length === 0 ? (
        <p className="px-5 pb-5 text-sm text-muted-foreground">Updates from the studio show up here as work moves.</p>
      ) : (
        <ol className="pb-2">
          {shown.map((item, index) => {
            const Icon = feedIcons[item.kind];
            return (
              <li key={item.id}>
                <Link href={item.href} className="flex gap-3 px-5 py-2.5 transition-colors hover:bg-muted/60">
                  {/* Timeline: icon with a connector down to the next item. */}
                  <span className="flex flex-col items-center">
                    <ToneIcon icon={<Icon />} tone={feedTone[item.kind]} />
                    {index < shown.length - 1 ? <span aria-hidden className="-mb-3.5 mt-1 w-0.5 flex-1 bg-border" /> : null}
                  </span>
                  <span className="min-w-0 flex-1 space-y-0.5 pb-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-sm font-medium">{item.title}</span>
                      <time dateTime={item.at} className="shrink-0 text-xs text-muted-foreground">
                        {relativeTime(item.at)}
                      </time>
                    </span>
                    <span className="line-clamp-2 block text-xs text-muted-foreground">{item.detail}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      )}
    </ListCard>
  );
}

/** Illustrated card: picture on the left, tag + copy + outline button on the right. */
function PromoCard() {
  return (
    <div className="flex overflow-hidden rounded-[20px] border bg-card text-card-foreground shadow-sm dark:shadow-none">
      <div className="relative flex w-[36%] max-w-56 shrink-0 items-center justify-center bg-[#68ef3f]/[0.22] dark:bg-[#68ef3f]/[0.12]">
        <span className="flex size-[76px] -rotate-[8deg] items-center justify-center rounded-full bg-[#68ef3f]/45">
          <CalendarDays className="size-[38px]" style={{ color: INK }} />
        </span>
        <Sparkles className="absolute right-[18px] top-[22px] size-[18px] text-[#122314] dark:text-[#68ef3f]" />
        <Sparkles className="absolute bottom-[26px] left-[18px] size-3 text-[#122314] dark:text-[#68ef3f]" />
      </div>
      <div className="flex-1 space-y-2 p-4 sm:p-5">
        <div className="flex items-center gap-2">
          <span className="rounded px-1.5 py-0.5 text-[10px] font-extrabold tracking-wide" style={{ backgroundColor: INK, color: BAND }}>
            NEW
          </span>
          <h2 className="text-[17px] font-semibold">Strategy call.</h2>
        </div>
        <p className="text-sm text-muted-foreground">Plan your next launch, campaign, or feature with the studio.</p>
        <Link
          href="/portal/meetings#request"
          className="mt-1 flex h-[42px] items-center justify-center rounded-[10px] border-[1.5px] border-foreground px-4 text-[15px] font-semibold transition-colors hover:bg-muted sm:inline-flex"
        >
          Request a meeting
        </Link>
      </div>
    </div>
  );
}

/** Quiet one-line billing reminder; the detail lives on Payments. */
function BillingLine({ count, amount }: { count: number; amount: number }) {
  return (
    <Link
      href="/portal/payments"
      className="flex items-center gap-3 rounded-[18px] border bg-card px-4 py-3.5 text-sm text-muted-foreground shadow-sm transition-colors hover:bg-muted/60 dark:shadow-none"
    >
      <CreditCard className="size-[18px]" />
      <span className="flex-1">
        {plural(count, "invoice")} to pay · {formatUsd(amount)}
      </span>
      <ChevronRight className="size-[18px]" />
    </Link>
  );
}
