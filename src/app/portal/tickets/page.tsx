import type { Metadata } from "next";
import Link from "next/link";
import { CircleCheck, Hourglass, LifeBuoy, MessageSquarePlus, MessageSquareReply, Plus } from "lucide-react";
import { Blocked, PreviewNote, QueryError } from "@/components/studio/Blocked";
import { ClientTicketList } from "@/components/studio/ticket/ClientTicketList";
import { EmptyState, HeroCard, MiniStat, PageIntro, heroStatus } from "@/components/studio/ui";
import { relativeTime } from "@/components/studio/project/labels";
import { Button } from "@/components/ui/button";
import { showPreview } from "@/lib/portal/sample";
import { requireClient } from "@/lib/portal/session";
import { listClientTickets } from "@/lib/portal/ticket-queries";
import { sampleClientTickets } from "@/lib/portal/ticket-sample";

export const metadata: Metadata = {
  title: "Support · FullStack Studio",
};

export default async function PortalTicketsPage() {
  const session = await requireClient();

  if (session.kind !== "ready") {
    if (session.kind === "unconfigured" && showPreview()) {
      return (
        <>
          <Blocked session={session} />
          <PreviewNote />
          <TicketsBody tickets={sampleClientTickets()} />
        </>
      );
    }
    return <Blocked session={session} />;
  }

  if (!session.profile.client_id) {
    return (
      <PageIntro
        title="Support"
        lede="Ask the studio to link this login to your company before opening tickets."
      />
    );
  }

  const result = await listClientTickets(session.profile.client_id);
  if (!result.ok) return <QueryError reason={result.reason} />;

  return <TicketsBody tickets={result.data} />;
}

function TicketsBody({ tickets }: { tickets: ReturnType<typeof sampleClientTickets> }) {
  const open = tickets.filter((ticket) => !isDone(ticket));
  const yours = open
    .filter((ticket) => ticket.status === "awaiting_client")
    .sort((a, b) => b.last_message_at.localeCompare(a.last_message_at));
  const withStudio = open.length - yours.length;
  const resolved = tickets.filter(isDone);
  const lastResolved = [...resolved].sort((a, b) =>
    (b.resolved_at ?? b.updated_at).localeCompare(a.resolved_at ?? a.updated_at),
  )[0];
  const first = yours[0];

  return (
    <div className="space-y-6">
      <PageIntro
        title="Support"
        lede="Ask for changes, report a problem, or ask a question. We reply within one business day."
        action={
          <Button asChild>
            <Link href="/portal/tickets/new">
              <Plus className="size-4" />
              Open ticket
            </Link>
          </Button>
        }
      />

      {tickets.length === 0 ? (
        <EmptyState
          icon={<LifeBuoy />}
          title="No tickets yet"
          description="Open one whenever you need something from the studio."
          action={
            <Button asChild>
              <Link href="/portal/tickets/new">Open ticket</Link>
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid gap-3 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-4">
            <HeroCard
              eyebrow="Open tickets"
              status={yours.length ? `${yours.length} waiting on you` : open.length ? "Studio is on it" : "All caught up"}
              statusColor={yours.length ? heroStatus.warn : open.length ? heroStatus.calm : heroStatus.good}
              value={String(open.length)}
              caption={
                yours.length
                  ? "Reply to keep things moving."
                  : open.length
                    ? "We reply within one business day."
                    : "Need something? Open a ticket anytime."
              }
              action={
                first
                  ? { label: `Reply to ${first.number}`, href: `/portal/tickets/${first.number}`, icon: <MessageSquareReply /> }
                  : open.length === 0
                    ? { label: "Open a ticket", href: "/portal/tickets/new", icon: <MessageSquarePlus /> }
                    : undefined
              }
            />
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-1 lg:gap-4">
              <MiniStat
                label="With the studio"
                value={String(withStudio)}
                hint="being worked on"
                icon={<Hourglass />}
                tone="violet"
              />
              <MiniStat
                label="Resolved"
                value={String(resolved.length)}
                hint={lastResolved ? `last ${relativeTime(lastResolved.resolved_at ?? lastResolved.updated_at)}` : "none yet"}
                icon={<CircleCheck />}
                tone="emerald"
              />
            </div>
          </div>
          <ClientTicketList tickets={tickets} />
        </>
      )}
    </div>
  );
}

function isDone(ticket: { status: string }) {
  return ticket.status === "resolved" || ticket.status === "closed";
}
