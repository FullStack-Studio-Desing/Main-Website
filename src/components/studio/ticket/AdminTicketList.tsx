"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { LifeBuoy } from "lucide-react";
import { FilterBar, matches } from "@/components/studio/FilterBar";
import { EmptyState, StatusBadge } from "@/components/studio/ui";
import { formatDate } from "@/lib/portal/format";
import type { TicketListItem } from "@/lib/portal/types";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

const STATUS_OPTIONS = [
  { value: "open", label: "Not started" },
  { value: "awaiting_studio", label: "Waiting on studio" },
  { value: "in_progress", label: "Working" },
  { value: "blocked", label: "Blocked" },
  { value: "awaiting_client", label: "Waiting on client" },
  { value: "resolved", label: "Resolved" },
  { value: "closed", label: "Closed" },
];

export function AdminTicketList({
  tickets,
  showClient = false,
  showProject = true,
  compact = false,
  filters = false,
}: {
  tickets: TicketListItem[];
  showClient?: boolean;
  showProject?: boolean;
  compact?: boolean;
  /** Search + status filter bar (admin inbox). */
  filters?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");

  const rows = useMemo(
    () =>
      tickets.filter(
        (ticket) =>
          (status === "all" || ticket.status === status) &&
          matches(
            query,
            ticket.number,
            ticket.title,
            ticket.description,
            ticket.project_name,
            ticket.company_name,
          ),
      ),
    [tickets, query, status],
  );

  if (tickets.length === 0) {
    return (
      <EmptyState
        icon={<LifeBuoy />}
        title="No tickets yet"
        description="Support tickets for this scope will show up here."
      />
    );
  }

  const table = (
    <Card className="overflow-hidden">
      <Table>
        {!compact ? (
          <TableHeader>
            <TableRow>
              <TableHead className="pl-6">Ticket</TableHead>
              {showClient ? <TableHead className="hidden sm:table-cell">Client</TableHead> : null}
              {showProject ? <TableHead className="hidden md:table-cell">Project</TableHead> : null}
              <TableHead className="hidden sm:table-cell">Updated</TableHead>
              <TableHead className="pr-6 text-right">Status</TableHead>
            </TableRow>
          </TableHeader>
        ) : null}
        <TableBody>
          {rows.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={2 + (showClient ? 1 : 0) + (showProject ? 1 : 0) + (compact ? 0 : 1)}
                className="h-20 text-center text-sm text-muted-foreground"
              >
                No tickets match these filters.
              </TableCell>
            </TableRow>
          ) : (
            rows.map((ticket) => (
              <TableRow key={ticket.id}>
                <TableCell className={cn("min-w-[12rem]", "pl-6")}>
                  <Link
                    href={`/admin/tickets/${ticket.number}`}
                    className="font-medium hover:underline"
                  >
                    {ticket.title}
                  </Link>
                  <span className="mt-0.5 block font-mono text-[13px] text-muted-foreground">
                    {ticket.number}
                  </span>
                </TableCell>
                {showClient ? (
                  <TableCell className="hidden text-muted-foreground sm:table-cell">
                    {ticket.company_name ? (
                      <Link href={`/admin/clients/${ticket.client_id}`} className="hover:underline">
                        {ticket.company_name}
                      </Link>
                    ) : (
                      "—"
                    )}
                  </TableCell>
                ) : null}
                {showProject ? (
                  <TableCell className="hidden text-muted-foreground md:table-cell">
                    {ticket.project_name ?? "General"}
                  </TableCell>
                ) : null}
                <TableCell className="hidden whitespace-nowrap text-xs text-muted-foreground sm:table-cell">
                  {formatDate(ticket.last_message_at.slice(0, 10))}
                </TableCell>
                <TableCell className="pr-6 text-right">
                  <StatusBadge status={ticket.status} />
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </Card>
  );

  if (!filters) return table;

  return (
    <div className="space-y-3">
      <FilterBar
        query={query}
        onQuery={setQuery}
        placeholder="Search by title, number, or client"
        status={status}
        onStatus={setStatus}
        statuses={STATUS_OPTIONS}
      />
      {table}
    </div>
  );
}

export { ticketWaitingLabel } from "@/components/studio/ticket/waiting-label";
