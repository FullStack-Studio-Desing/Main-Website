// Color system for the client portal. Full class strings so Tailwind keeps them.
import type { TaskStatus } from "@/lib/portal/types";

export type Tone = "emerald" | "sky" | "amber" | "rose" | "violet" | "slate";

/** Icon chip + accent for stat cards. */
export const toneChip: Record<Tone, string> = {
  emerald: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
  sky: "bg-sky-500/15 text-sky-600 dark:text-sky-400",
  amber: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
  rose: "bg-rose-500/15 text-rose-600 dark:text-rose-400",
  violet: "bg-violet-500/15 text-violet-600 dark:text-violet-400",
  slate: "bg-slate-500/15 text-slate-600 dark:text-slate-300",
};

export const toneAccent: Record<Tone, string> = {
  emerald: "before:bg-emerald-500",
  sky: "before:bg-sky-500",
  amber: "before:bg-amber-500",
  rose: "before:bg-rose-500",
  violet: "before:bg-violet-500",
  slate: "before:bg-slate-400",
};

const toneBar: Record<Tone, string> = {
  emerald: "bg-emerald-500",
  sky: "bg-sky-500",
  amber: "bg-amber-500",
  rose: "bg-rose-500",
  violet: "bg-violet-500",
  slate: "bg-slate-400",
};

const toneTrack: Record<Tone, string> = {
  emerald: "bg-emerald-500/15",
  sky: "bg-sky-500/15",
  amber: "bg-amber-500/15",
  rose: "bg-rose-500/15",
  violet: "bg-violet-500/15",
  slate: "bg-slate-500/15",
};

const toneText: Record<Tone, string> = {
  emerald: "text-emerald-600 dark:text-emerald-400",
  sky: "text-sky-600 dark:text-sky-400",
  amber: "text-amber-600 dark:text-amber-400",
  rose: "text-rose-600 dark:text-rose-400",
  violet: "text-violet-600 dark:text-violet-400",
  slate: "text-slate-600 dark:text-slate-300",
};

/** Further from done = warmer. Done = emerald. */
export function progressTone(percent: number): Tone {
  if (percent >= 100) return "emerald";
  if (percent >= 67) return "sky";
  if (percent >= 34) return "amber";
  return "rose";
}

export function progressClasses(percent: number) {
  const tone = progressTone(percent);
  return { bar: toneBar[tone], track: toneTrack[tone], text: toneText[tone] };
}

/** Task status colors, shared by the stacked progress bar, legend, and badges. */
export const taskStatusTone: Record<TaskStatus, Tone> = {
  done: "emerald",
  in_progress: "sky",
  blocked: "rose",
  todo: "slate",
};

export function taskBar(status: TaskStatus) {
  return toneBar[taskStatusTone[status]];
}

export const taskBadge: Record<TaskStatus, string> = {
  done: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  in_progress: "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  blocked: "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300",
  todo: "border-slate-400/30 bg-slate-500/10 text-slate-700 dark:text-slate-300",
};

const roleTone: Record<string, Tone> = {
  Owner: "violet",
  Billing: "amber",
  Marketing: "rose",
  Technical: "sky",
  Operations: "emerald",
};

/** Avatar / chip colors for a person's role. */
export function roleChip(role: string) {
  return toneChip[roleTone[role] ?? "slate"];
}

/** Solid dot / bar color for a tone. */
export const toneSolid = toneBar;

/** Icon or text color for a tone. */
export const toneTextClass = toneText;

/** Colored status pill: 10% fill, 30% border, strong text (same as the client app). */
export const tonePill: Record<Tone, string> = {
  emerald: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  sky: "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  amber: "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  rose: "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300",
  violet: "border-violet-500/30 bg-violet-500/10 text-violet-700 dark:text-violet-300",
  slate: "border-slate-400/30 bg-slate-500/10 text-slate-700 dark:text-slate-300",
};

/**
 * Status colors from the client app: amber = someone's move or money to collect,
 * sky = being built, violet = getting started or with the studio, rose = stuck,
 * emerald = done or paid, slate = closed out.
 */
export const statusTone: Record<string, Tone> = {
  // Clients, projects, reports
  active: "sky",
  planning: "violet",
  paused: "amber",
  completed: "emerald",
  cancelled: "slate",
  archived: "slate",
  published: "emerald",
  // Tickets
  open: "slate",
  awaiting_studio: "violet",
  awaiting_client: "amber",
  in_progress: "sky",
  blocked: "rose",
  resolved: "emerald",
  closed: "slate",
  // Invoices and payments
  sent: "amber",
  pending: "amber",
  overdue: "rose",
  failed: "rose",
  paid: "emerald",
  refunded: "violet",
  partially_refunded: "violet",
  draft: "slate",
  void: "slate",
  // Tasks
  todo: "slate",
  done: "emerald",
};
