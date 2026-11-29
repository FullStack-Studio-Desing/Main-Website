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
      column: "border-slate-200 bg-slate-50/80 dark:border-slate-700 dark:bg-slate-900/50",
      header: "border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-200",
      dot: "bg-slate-400 dark:bg-slate-400",
      drop: "border-slate-400 bg-slate-100 dark:border-slate-500 dark:bg-slate-800/80",
    },
  },
  {
    id: "working",
    label: "Working",
    statuses: ["in_progress"],
    writeStatus: "in_progress",
    tone: {
      column: "border-sky-200 bg-sky-50/80 dark:border-sky-800 dark:bg-sky-950/40",
      header: "border-sky-200 text-sky-800 dark:border-sky-800 dark:text-sky-200",
      dot: "bg-sky-500 dark:bg-sky-400",
      drop: "border-sky-400 bg-sky-100 dark:border-sky-500 dark:bg-sky-900/70",
    },
  },
  {
    id: "blocked",
    label: "Blocked",
    statuses: ["blocked", "awaiting_client"],
    writeStatus: "blocked",
    tone: {
      column: "border-amber-200 bg-amber-50/80 dark:border-amber-800 dark:bg-amber-950/35",
      header: "border-amber-200 text-amber-900 dark:border-amber-800 dark:text-amber-200",
      dot: "bg-amber-500 dark:bg-amber-400",
      drop: "border-amber-400 bg-amber-100 dark:border-amber-500 dark:bg-amber-900/60",
    },
  },
  {
    id: "resolved",
    label: "Resolved",
    statuses: ["resolved", "closed"],
    writeStatus: "resolved",
    tone: {
      column: "border-emerald-200 bg-emerald-50/80 dark:border-emerald-800 dark:bg-emerald-950/35",
      header: "border-emerald-200 text-emerald-900 dark:border-emerald-800 dark:text-emerald-200",
      dot: "bg-emerald-500 dark:bg-emerald-400",
      drop: "border-emerald-400 bg-emerald-100 dark:border-emerald-500 dark:bg-emerald-900/60",
    },
  },
];

export function ticketPipelineColumn(status: TicketStatus | string): TicketPipelineColumn {
  const match = TICKET_PIPELINE.find((column) =>
    column.statuses.includes(status as TicketStatus),
  );
  return match?.id ?? "not_started";
}
