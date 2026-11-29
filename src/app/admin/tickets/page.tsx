import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Blocked, PreviewNote, QueryError } from "@/components/studio/Blocked";
import { ticketPipelineColumn } from "@/components/studio/ticket/pipeline";
import { TicketPipeline } from "@/components/studio/ticket/TicketPipeline";
import { PageIntro, StatCard } from "@/components/studio/ui";
import { Button } from "@/components/ui/button";
import { showPreview } from "@/lib/portal/sample";
import { requireAdmin } from "@/lib/portal/session";
import { listAdminTickets } from "@/lib/portal/ticket-queries";
import { sampleAdminTickets } from "@/lib/portal/ticket-sample";
import type { TicketListItem } from "@/lib/portal/types";

export const metadata: Metadata = {
  title: "Support · FullStack Studio CRM",
};

export default async function AdminTicketsPage({
  searchParams,
}: {
  searchParams: Promise<{ client?: string }>;
}) {
  const session = await requireAdmin();
  const { client: clientId } = await searchParams;

  if (session.kind !== "ready") {
    if (session.kind === "unconfigured" && showPreview()) {
      const preview = sampleAdminTickets().filter(
        (ticket) => !clientId || ticket.client_id === clientId,
      );
      return (
        <>
          <Blocked session={session} />
          <PreviewNote />
          <TicketsInbox tickets={preview} />
        </>
      );
    }
    return <Blocked session={session} />;
  }

  const listRes = await listAdminTickets({
    status: "all",
    clientId: clientId || undefined,
    limit: 200,
  });
  if (!listRes.ok) return <QueryError reason={listRes.reason} />;

  return <TicketsInbox tickets={listRes.data} />;
}

function pipelineCounts(tickets: TicketListItem[]) {
  const counts = { not_started: 0, working: 0, blocked: 0, resolved: 0 };
  for (const ticket of tickets) {
    counts[ticketPipelineColumn(ticket.status)] += 1;
  }
  return counts;
}

function TicketsInbox({ tickets }: { tickets: TicketListItem[] }) {
  const counts = pipelineCounts(tickets);

  return (
    <div className="space-y-8">
      <PageIntro
        title="Support"
        lede="Ticket pipeline across every company."
        action={
          <Button asChild variant="outline" disabled>
            <Link href="/admin/tickets/new">
              <Plus className="size-4" />
              New ticket
            </Link>
          </Button>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Not started" value={String(counts.not_started)} />
        <StatCard label="Working" value={String(counts.working)} />
        <StatCard label="Blocked" value={String(counts.blocked)} />
        <StatCard label="Resolved" value={String(counts.resolved)} />
      </div>
      <TicketPipeline tickets={tickets} />
    </div>
  );
}
