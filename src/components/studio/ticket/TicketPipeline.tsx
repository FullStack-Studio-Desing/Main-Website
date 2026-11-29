"use client";

import { useEffect, useMemo, useOptimistic, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { LifeBuoy } from "lucide-react";
import { FilterBar, matches } from "@/components/studio/FilterBar";
import { EmptyState } from "@/components/studio/ui";
import { TICKET_PIPELINE, ticketPipelineColumn } from "@/components/studio/ticket/pipeline";
import { TicketConversation } from "@/components/studio/tickets/TicketConversation";
import { formatDate } from "@/lib/portal/format";
import { loadAdminTicketDetail, setTicketStatus } from "@/lib/portal/ticket-actions";
import { sampleTicketDetail } from "@/lib/portal/ticket-sample";
import type {
  TicketDetail,
  TicketListItem,
  TicketPipelineColumn,
  TicketStatus,
} from "@/lib/portal/types";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const FILTER_STATUSES = TICKET_PIPELINE.map((column) => ({
  value: column.id,
  label: column.label,
}));

const DRAG_TYPE = "application/x-ticket-number";

export function TicketPipeline({ tickets }: { tickets: TicketListItem[] }) {
  const [query, setQuery] = useState("");
  const [columnFilter, setColumnFilter] = useState("all");
  const [draggingNumber, setDraggingNumber] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<TicketPipelineColumn | null>(null);
  const [selectedNumber, setSelectedNumber] = useState<string | null>(null);
  const [detail, setDetail] = useState<TicketDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const dragged = useRef(false);
  const [optimistic, setOptimistic] = useOptimistic(
    tickets,
    (current, update: { number: string; status: TicketStatus }) =>
      current.map((ticket) =>
        ticket.number === update.number ? { ...ticket, status: update.status } : ticket,
      ),
  );
  const [, startTransition] = useTransition();

  const byNumber = useMemo(() => {
    const map = new Map<string, TicketListItem>();
    for (const ticket of optimistic) map.set(ticket.number, ticket);
    return map;
  }, [optimistic]);

  const filtered = useMemo(
    () =>
      optimistic.filter((ticket) => {
        const column = ticketPipelineColumn(ticket.status);
        return (
          (columnFilter === "all" || column === columnFilter) &&
          matches(
            query,
            ticket.number,
            ticket.title,
            ticket.description,
            ticket.project_name,
            ticket.company_name,
          )
        );
      }),
    [optimistic, query, columnFilter],
  );

  const columns = useMemo(
    () =>
      TICKET_PIPELINE.map((column) => ({
        ...column,
        tickets: filtered
          .filter((ticket) => ticketPipelineColumn(ticket.status) === column.id)
          .sort((a, b) => a.last_message_at.localeCompare(b.last_message_at)),
      })),
    [filtered],
  );

  useEffect(() => {
    if (!selectedNumber) {
      setDetail(null);
      setDetailError(null);
      setDetailLoading(false);
      return;
    }

    let cancelled = false;
    setDetail(null);
    setDetailError(null);
    setDetailLoading(true);

    void loadAdminTicketDetail(selectedNumber)
      .then((loaded) => {
        if (cancelled) return;
        if (loaded) {
          setDetail(loaded);
          return;
        }
        const preview = sampleTicketDetail(selectedNumber);
        if (preview) {
          setDetail(preview);
          return;
        }
        setDetailError("Couldn’t load this ticket.");
      })
      .catch(() => {
        if (!cancelled) setDetailError("Couldn’t load this ticket.");
      })
      .finally(() => {
        if (!cancelled) setDetailLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedNumber]);

  function moveTicket(ticket: TicketListItem, nextColumn: TicketPipelineColumn) {
    const column = TICKET_PIPELINE.find((item) => item.id === nextColumn);
    if (!column || ticketPipelineColumn(ticket.status) === nextColumn) return;

    startTransition(async () => {
      setOptimistic({ number: ticket.number, status: column.writeStatus });
      const result = await setTicketStatus(ticket.number, column.writeStatus);
      if (result?.error) {
        toast.error(result.error);
        return;
      }
      if (result?.notice) toast.success(result.notice);
    });
  }

  function onDropColumn(columnId: TicketPipelineColumn) {
    const number = draggingNumber;
    setDraggingNumber(null);
    setDropTarget(null);
    if (!number) return;
    const ticket = byNumber.get(number);
    if (!ticket) return;
    moveTicket(ticket, columnId);
  }

  if (tickets.length === 0) {
    return (
      <EmptyState
        icon={<LifeBuoy />}
        title="No tickets yet"
        description="Support tickets will show up on this board."
      />
    );
  }

  return (
    <div className="space-y-4">
      <FilterBar
        query={query}
        onQuery={setQuery}
        placeholder="Search by title, number, or client"
        status={columnFilter}
        onStatus={setColumnFilter}
        statuses={FILTER_STATUSES}
      />

      <div className="-mx-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
        <div className="flex w-max min-w-full gap-4">
        {columns.map((column) => {
          const isTarget = dropTarget === column.id && draggingNumber != null;
          return (
            <section
              key={column.id}
              className={cn(
                "flex min-h-[16rem] w-[min(90vw,28rem)] shrink-0 flex-col rounded-xl border transition-colors",
                column.tone.column,
                isTarget && column.tone.drop,
              )}
              onDragOver={(event) => {
                if (!draggingNumber) return;
                event.preventDefault();
                event.dataTransfer.dropEffect = "move";
                if (dropTarget !== column.id) setDropTarget(column.id);
              }}
              onDragLeave={(event) => {
                if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
                if (dropTarget === column.id) setDropTarget(null);
              }}
              onDrop={(event) => {
                event.preventDefault();
                onDropColumn(column.id);
              }}
            >
              <header
                className={cn(
                  "flex items-center justify-between gap-2 border-b px-4 py-3",
                  column.tone.header,
                )}
              >
                <h3 className="flex items-center gap-2 text-sm font-medium">
                  <span className={cn("size-2 shrink-0 rounded-full", column.tone.dot)} aria-hidden />
                  {column.label}
                </h3>
                <span className="tabular-nums text-xs opacity-70">{column.tickets.length}</span>
              </header>
              <ul className="flex flex-1 flex-col gap-2 p-3">
                {column.tickets.length === 0 ? (
                  <li className="px-1 py-6 text-center text-xs text-muted-foreground">
                    {draggingNumber ? "Drop here" : "Empty"}
                  </li>
                ) : (
                  column.tickets.map((ticket) => {
                    const dragging = draggingNumber === ticket.number;
                    return (
                      <li key={ticket.id}>
                        <article
                          role="button"
                          tabIndex={0}
                          draggable
                          onDragStart={(event) => {
                            dragged.current = true;
                            event.dataTransfer.setData(DRAG_TYPE, ticket.number);
                            event.dataTransfer.setData("text/plain", ticket.number);
                            event.dataTransfer.effectAllowed = "move";
                            setDraggingNumber(ticket.number);
                          }}
                          onDragEnd={() => {
                            setDraggingNumber(null);
                            setDropTarget(null);
                            window.setTimeout(() => {
                              dragged.current = false;
                            }, 0);
                          }}
                          onClick={() => {
                            if (dragged.current || draggingNumber) return;
                            setSelectedNumber(ticket.number);
                          }}
                          onKeyDown={(event) => {
                            if (event.key === "Enter" || event.key === " ") {
                              event.preventDefault();
                              setSelectedNumber(ticket.number);
                            }
                          }}
                          className={cn(
                            "cursor-grab rounded-lg border border-border bg-card p-3 text-left text-card-foreground shadow-sm outline-none transition-colors hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing dark:shadow-none",
                            dragging && "opacity-40",
                          )}
                        >
                          <p className="text-sm leading-snug text-foreground">{ticket.title}</p>
                          {ticket.project_name ? (
                            <p className="mt-1 truncate text-xs text-muted-foreground">
                              {ticket.project_name}
                            </p>
                          ) : null}
                          <p className="mt-2 text-[11px] text-muted-foreground">
                            {formatDate(ticket.last_message_at.slice(0, 10))}
                          </p>
                        </article>
                      </li>
                    );
                  })
                )}
              </ul>
            </section>
          );
        })}
        </div>
      </div>

      <Dialog
        open={Boolean(selectedNumber)}
        onOpenChange={(open) => {
          if (!open) setSelectedNumber(null);
        }}
      >
        <DialogContent className="studio-app flex h-[min(92dvh,44rem)] w-[min(96vw,72rem)] max-w-6xl flex-col gap-0 overflow-hidden p-0 sm:rounded-xl">
          <DialogHeader className="sr-only">
            <DialogTitle>Ticket details</DialogTitle>
            <DialogDescription>Full ticket conversation and details</DialogDescription>
          </DialogHeader>
          <div className="min-h-0 flex-1 overflow-hidden p-6 pt-10">
            {detailLoading ? (
              <p className="text-sm text-muted-foreground">Loading ticket…</p>
            ) : detailError ? (
              <p className="text-sm text-destructive">{detailError}</p>
            ) : detail ? (
              <TicketConversation
                detail={detail}
                backHref="/admin/tickets"
                mode="admin"
                embedded
                onUpdated={() => {
                  if (!selectedNumber) return;
                  void loadAdminTicketDetail(selectedNumber).then((loaded) => {
                    if (loaded) setDetail(loaded);
                  });
                }}
              />
            ) : null}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
