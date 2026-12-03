"use client";

import { useState } from "react";
import { LifeBuoy, MessageSquare } from "lucide-react";
import { PillFilter } from "@/components/studio/PillFilter";
import { AccentCard, EmptyState, StatusBadge } from "@/components/studio/ui";
import { relativeTime } from "@/components/studio/project/labels";
import { statusTone } from "@/components/studio/portal/tones";
import type { TicketListItem } from "@/lib/portal/types";
import { cn } from "@/lib/utils";

type Filter = "open" | "you" | "resolved" | "all";

const isDone = (ticket: TicketListItem) => ticket.status === "resolved" || ticket.status === "closed";
const needsYou = (ticket: TicketListItem) => ticket.status === "awaiting_client";

export function ClientTicketList({ tickets }: { tickets: TicketListItem[] }) {
  const open = tickets.filter((ticket) => !isDone(ticket));
  const yours = open.filter(needsYou);
  const resolved = tickets.filter(isDone);
  const [filter, setFilter] = useState<Filter>(yours.length ? "you" : open.length ? "open" : "all");

  if (tickets.length === 0) {
    return (
      <EmptyState
        icon={<LifeBuoy />}
        title="No tickets yet"
        description="Open one whenever you need something from the studio."
      />
    );
  }

  const rows = filter === "open" ? open : filter === "you" ? yours : filter === "resolved" ? resolved : tickets;

  return (
    <div className="space-y-3.5">
      <PillFilter
        options={[
          { value: "open", label: "Open", count: open.length },
          { value: "you", label: "Waiting on you", count: yours.length },
          { value: "resolved", label: "Resolved", count: resolved.length },
          { value: "all", label: "All", count: tickets.length },
        ]}
        value={filter}
        onChange={setFilter}
      />
      {rows.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">
          {filter === "you" ? "Nothing is waiting on you." : "No tickets here."}
        </p>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {rows.map((ticket) => (
            <AccentCard
              key={ticket.id}
              tone={statusTone[ticket.status] ?? "slate"}
              href={`/portal/tickets/${ticket.number}`}
            >
              <div className="flex items-center justify-between gap-3">
                <StatusBadge status={ticket.status} />
                <span className="text-xs text-muted-foreground">{relativeTime(ticket.last_message_at)}</span>
              </div>
              <div className="space-y-1">
                <p className="flex items-center gap-2">
                  {ticket.unread ? <span aria-label="Unread" className="size-2 shrink-0 rounded-full bg-rose-500" /> : null}
                  <span className={cn("truncate text-base", ticket.unread ? "font-bold" : "font-semibold")}>{ticket.title}</span>
                </p>
                <p className="flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                  <span className="font-mono">{ticket.number}</span>
                  <span aria-hidden>·</span>
                  <span className="truncate">{ticket.project_name ?? "General"}</span>
                  {ticket.unread ? (
                    <>
                      <span aria-hidden>·</span>
                      <MessageSquare className="size-3" />
                      <span>New reply</span>
                    </>
                  ) : null}
                </p>
              </div>
            </AccentCard>
          ))}
        </div>
      )}
    </div>
  );
}
