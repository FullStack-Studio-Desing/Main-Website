"use client";

import { useEffect, useMemo, useOptimistic, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { ChevronLeft, ChevronRight, LifeBuoy } from "lucide-react";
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
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const FILTER_STATUSES = TICKET_PIPELINE.map((column) => ({
  value: column.id,
  label: column.label,
}));

const DRAG_TYPE = "application/x-ticket-number";

function resolveDetail(number: string, loaded: TicketDetail | null): TicketDetail | null {
  if (loaded) return loaded;
  return sampleTicketDetail(number);
}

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
  const detailCache = useRef(new Map<string, TicketDetail>());
  const inflight = useRef(new Map<string, Promise<TicketDetail | null>>());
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

  /** Board order for prev/next inside the open dialog. */
  const browseOrder = useMemo(
    () => columns.flatMap((column) => column.tickets.map((ticket) => ticket.number)),
    [columns],
  );
  const selectedIndex = selectedNumber ? browseOrder.indexOf(selectedNumber) : -1;
  const prevNumber = selectedIndex > 0 ? browseOrder[selectedIndex - 1] : null;
  const nextNumber =
    selectedIndex >= 0 && selectedIndex < browseOrder.length - 1
      ? browseOrder[selectedIndex + 1]
      : null;

  function remember(number: string, loaded: TicketDetail) {
    detailCache.current.set(number, loaded);
  }

  function fetchDetail(number: string): Promise<TicketDetail | null> {
    const existing = inflight.current.get(number);
    if (existing) return existing;

    const request = loadAdminTicketDetail(number)
      .then((loaded) => {
        const resolved = resolveDetail(number, loaded);
        if (resolved) remember(number, resolved);
        return resolved;
      })
      .catch(() => null)
      .finally(() => {
        inflight.current.delete(number);
      });

    inflight.current.set(number, request);
    return request;
  }

  function prefetchDetail(number: string) {
    if (detailCache.current.has(number) || inflight.current.has(number)) return;
    void fetchDetail(number);
  }

  function openTicket(number: string) {
    const cached = detailCache.current.get(number);
    if (cached) {
      setDetail(cached);
      setDetailError(null);
      setDetailLoading(false);
    } else if (detail?.ticket.number !== number) {
      // Keep the previous ticket visible while the next one loads so close→open
      // (or in-dialog next) does not flash an empty dialog.
      setDetailLoading(true);
      setDetailError(null);
    }
    setSelectedNumber(number);
  }

  useEffect(() => {
    if (!selectedNumber) {
      setDetailLoading(false);
      setDetailError(null);
      return;
    }

    let cancelled = false;
    const cached = detailCache.current.get(selectedNumber);
    if (cached) {
      setDetail(cached);
      setDetailLoading(false);
      setDetailError(null);
    } else {
      setDetailLoading(true);
      setDetailError(null);
    }

    void fetchDetail(selectedNumber).then((loaded) => {
      if (cancelled) return;
      if (loaded) {
        setDetail(loaded);
        setDetailError(null);
        return;
      }
      setDetailError("Couldn’t load this ticket.");
      if (!detailCache.current.has(selectedNumber)) setDetail(null);
    }).finally(() => {
      if (!cancelled) setDetailLoading(false);
    });

    return () => {
      cancelled = true;
    };
    // fetchDetail / cache are stable refs; only re-run when the open ticket changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional
  }, [selectedNumber]);

  // Warm the neighbors so next/prev (or the next board click) feels instant.
  useEffect(() => {
    if (!selectedNumber) return;
    if (prevNumber) prefetchDetail(prevNumber);
    if (nextNumber) prefetchDetail(nextNumber);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional
  }, [selectedNumber, prevNumber, nextNumber]);

  useEffect(() => {
    if (!selectedNumber) return;
    function onKey(event: KeyboardEvent) {
      if (event.defaultPrevented) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "TEXTAREA" || target.tagName === "INPUT" || target.isContentEditable)) {
        return;
      }
      if (event.key === "ArrowLeft" && prevNumber) {
        event.preventDefault();
        openTicket(prevNumber);
      } else if (event.key === "ArrowRight" && nextNumber) {
        event.preventDefault();
        openTicket(nextNumber);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional
  }, [selectedNumber, prevNumber, nextNumber]);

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

  const activeDetail =
    detail && selectedNumber && detail.ticket.number === selectedNumber ? detail : null;
  const pendingTicket = selectedNumber ? byNumber.get(selectedNumber) : null;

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
                          onPointerEnter={() => prefetchDetail(ticket.number)}
                          onFocus={() => prefetchDetail(ticket.number)}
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
                            openTicket(ticket.number);
                          }}
                          onKeyDown={(event) => {
                            if (event.key === "Enter" || event.key === " ") {
                              event.preventDefault();
                              openTicket(ticket.number);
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
          if (!open) {
            setSelectedNumber(null);
            // Keep cached details; only drop the visible panel so the next open is warm.
            setDetail(null);
            setDetailLoading(false);
            setDetailError(null);
            document.body.style.pointerEvents = "";
          }
        }}
      >
        <DialogContent className="studio-app flex h-[min(92dvh,44rem)] w-[min(96vw,72rem)] max-w-6xl flex-col gap-0 overflow-hidden p-0 sm:rounded-xl">
          <DialogHeader className="sr-only">
            <DialogTitle>Ticket details</DialogTitle>
            <DialogDescription>Full ticket conversation and details</DialogDescription>
          </DialogHeader>
          {(prevNumber || nextNumber) && selectedNumber ? (
            <div className="absolute left-4 top-3 z-10 flex items-center gap-1">
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="size-8"
                disabled={!prevNumber}
                aria-label="Previous ticket"
                onClick={() => prevNumber && openTicket(prevNumber)}
              >
                <ChevronLeft className="size-4" />
              </Button>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="size-8"
                disabled={!nextNumber}
                aria-label="Next ticket"
                onClick={() => nextNumber && openTicket(nextNumber)}
              >
                <ChevronRight className="size-4" />
              </Button>
              <span className="ml-1 font-mono text-[11px] text-muted-foreground">
                {selectedNumber}
                {selectedIndex >= 0 ? (
                  <span className="text-muted-foreground/70">
                    {" "}
                    · {selectedIndex + 1}/{browseOrder.length}
                  </span>
                ) : null}
              </span>
            </div>
          ) : null}
          <div className="relative min-h-0 flex-1 overflow-hidden p-6 pt-10">
            {detailError && !activeDetail ? (
              <p className="text-sm text-destructive">{detailError}</p>
            ) : activeDetail ? (
              <div className={cn("h-full", detailLoading && "pointer-events-none opacity-60")}>
                <TicketConversation
                  key={activeDetail.ticket.number}
                  detail={activeDetail}
                  backHref="/admin/tickets"
                  mode="admin"
                  embedded
                  onUpdated={() => {
                    if (!selectedNumber) return;
                    detailCache.current.delete(selectedNumber);
                    inflight.current.delete(selectedNumber);
                    void fetchDetail(selectedNumber).then((loaded) => {
                      if (loaded && selectedNumber) setDetail(loaded);
                    });
                  }}
                />
              </div>
            ) : detailLoading ? (
              <div className="space-y-2">
                {pendingTicket ? (
                  <>
                    <p className="font-mono text-[11px] text-muted-foreground">{pendingTicket.number}</p>
                    <h2 className="text-lg font-semibold tracking-tight">{pendingTicket.title}</h2>
                  </>
                ) : null}
                <p className="text-sm text-muted-foreground">Loading ticket…</p>
              </div>
            ) : null}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
