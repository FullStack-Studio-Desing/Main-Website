import type { TicketPipelineColumn, TicketStatus } from "@/lib/portal/types";

export const TICKET_PIPELINE: {
  id: TicketPipelineColumn;
  label: string;
  /** Statuses that land in this column. */
  statuses: TicketStatus[];
  /** Status written when a ticket is moved here. */
  writeStatus: TicketStatus;
  /** Column surface / accent classes. */
  tone: {
    column: string;
    header: string;
    dot: string;
    drop: string;
  };
}[] = [
  {
    id: "not_started",
    label: "Not started",
    statuses: ["open", "awaiting_studio"],
    writeStatus: "open",
    tone: {
      column: "border-slate-200 bg-slate-50/80",
      header: "border-slate-200 text-slate-700",
      dot: "bg-slate-400",
      drop: "border-slate-400 bg-slate-100",
    },
  },
  {
    id: "working",
    label: "Working",
    statuses: ["in_progress"],
    writeStatus: "in_progress",
    tone: {
      column: "border-sky-200 bg-sky-50/80",
      header: "border-sky-200 text-sky-800",
      dot: "bg-sky-500",
      drop: "border-sky-400 bg-sky-100",
    },
  },
  {
    id: "blocked",
    label: "Blocked",
    statuses: ["blocked", "awaiting_client"],
    writeStatus: "blocked",
    tone: {
      column: "border-amber-200 bg-amber-50/80",
      header: "border-amber-200 text-amber-900",
      dot: "bg-amber-500",
      drop: "border-amber-400 bg-amber-100",
    },
  },
  {
    id: "resolved",
    label: "Resolved",
    statuses: ["resolved", "closed"],
    writeStatus: "resolved",
    tone: {
      column: "border-emerald-200 bg-emerald-50/80",
      header: "border-emerald-200 text-emerald-900",
      dot: "bg-emerald-500",
      drop: "border-emerald-400 bg-emerald-100",
    },
  },
];

export function ticketPipelineColumn(status: TicketStatus | string): TicketPipelineColumn {
  const match = TICKET_PIPELINE.find((column) =>
    column.statuses.includes(status as TicketStatus),
  );
  return match?.id ?? "not_started";
}
