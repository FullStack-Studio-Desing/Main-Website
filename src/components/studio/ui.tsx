import Link from "next/link";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Alert as UiAlert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { todayISO } from "@/lib/portal/format";
import type { ProjectRecord } from "@/lib/portal/types";
import { cn } from "@/lib/utils";
import {
  statusTone,
  toneAccent,
  toneChip,
  tonePill,
  toneSolid,
  type Tone,
} from "@/components/studio/portal/tones";

type BadgeVariant = "default" | "secondary" | "destructive" | "outline";

// Every status the CRM renders, mapped onto the four shadcn badge variants.
const badges: Record<string, { variant: BadgeVariant; label: string }> = {
  // Clients, projects, reports
  active: { variant: "default", label: "Active" },
  paused: { variant: "secondary", label: "Paused" },
  archived: { variant: "outline", label: "Archived" },
  planning: { variant: "secondary", label: "Planning" },
  completed: { variant: "default", label: "Completed" },
  cancelled: { variant: "destructive", label: "Cancelled" },
  published: { variant: "default", label: "Published" },
  // Payments and invoices
  paid: { variant: "default", label: "Paid" },
  pending: { variant: "secondary", label: "Pending" },
  failed: { variant: "destructive", label: "Failed" },
  refunded: { variant: "outline", label: "Refunded" },
  partially_refunded: { variant: "outline", label: "Partly refunded" },
  draft: { variant: "secondary", label: "Draft" },
  sent: { variant: "secondary", label: "Sent" },
  void: { variant: "outline", label: "Void" },
  overdue: { variant: "destructive", label: "Overdue" },
  // Support tickets
  open: { variant: "default", label: "Not started" },
  awaiting_studio: { variant: "secondary", label: "Waiting on studio" },
  awaiting_client: { variant: "outline", label: "Waiting on client" },
  resolved: { variant: "outline", label: "Resolved" },
  closed: { variant: "outline", label: "Closed" },
  bug: { variant: "destructive", label: "Bug" },
  change_request: { variant: "secondary", label: "Change request" },
  question: { variant: "outline", label: "Question" },
  content_update: { variant: "secondary", label: "Content update" },
  billing: { variant: "outline", label: "Billing" },
  account: { variant: "outline", label: "Account" },
  other: { variant: "outline", label: "Other" },
  // Tasks (+ ticket "Working" uses in_progress)
  todo: { variant: "outline", label: "To do" },
  in_progress: { variant: "secondary", label: "Working" },
  blocked: { variant: "destructive", label: "Blocked" },
  done: { variant: "default", label: "Done" },
  // Task priority
  low: { variant: "outline", label: "Low" },
  normal: { variant: "secondary", label: "Normal" },
  high: { variant: "default", label: "High" },
  urgent: { variant: "destructive", label: "Urgent" },
  // Project updates
  note: { variant: "outline", label: "Note" },
  milestone: { variant: "secondary", label: "Milestone" },
  delivery: { variant: "default", label: "Delivery" },
  blocker: { variant: "destructive", label: "Blocker" },
};

export function statusLabel(status: string) {
  return badges[status]?.label ?? status;
}

export function Field({
  label,
  hint,
  className,
  children,
}: {
  label: string;
  hint?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("space-y-2", className)}>
      <Label>{label}</Label>
      {children}
      {hint ? <p className="text-sm text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function Alert({
  tone,
  children,
}: {
  tone: "error" | "notice";
  children: ReactNode;
}) {
  return (
    <UiAlert
      variant={tone === "error" ? "destructive" : "default"}
      role={tone === "error" ? "alert" : "status"}
    >
      <AlertDescription>{children}</AlertDescription>
    </UiAlert>
  );
}

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const tone = statusTone[status];
  if (tone) return <ToneBadge tone={tone} label={statusLabel(status)} className={className} />;
  return (
    <Badge variant={badges[status]?.variant ?? "outline"} className={cn("whitespace-nowrap", className)}>
      {statusLabel(status)}
    </Badge>
  );
}

/** Colored status pill with a dot, so each state reads at a glance. */
export function ToneBadge({ tone, label, className }: { tone: Tone; label: string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold",
        tonePill[tone],
        className,
      )}
    >
      <span aria-hidden className={cn("size-1.5 rounded-full", toneSolid[tone])} />
      {label}
    </span>
  );
}

export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Button asChild variant="link" className="h-auto p-0 text-muted-foreground">
      <Link href={href}>{children}</Link>
    </Button>
  );
}

export function PageIntro({
  eyebrow,
  title,
  lede,
  action,
}: {
  eyebrow?: string;
  title: string;
  lede?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0 max-w-2xl space-y-1">
        {eyebrow ? <p className="text-sm text-muted-foreground">{eyebrow}</p> : null}
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          {title}
        </h1>
        {lede ? <p className="text-sm text-muted-foreground">{lede}</p> : null}
      </div>
      {action ? <div className="flex flex-wrap items-center gap-2">{action}</div> : null}
    </div>
  );
}

export function Section({
  id,
  title,
  lede,
  children,
}: {
  id?: string;
  title: string;
  lede?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="mt-10 scroll-mt-8">
      <div className="space-y-1">
        <h2 className="text-xl font-semibold tracking-tight text-foreground">{title}</h2>
        {lede ? <p className="max-w-2xl text-sm text-muted-foreground">{lede}</p> : null}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

/** KPI tile: label + icon on top, big value, optional hint underneath. */
export function StatCard({
  label,
  value,
  hint,
  icon,
  className,
  tone,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: ReactNode;
  className?: string;
  /** Portal only: colored icon chip and top accent. */
  tone?: Tone;
}) {
  return (
    <Card
      className={cn(
        tone &&
          cn(
            "relative overflow-hidden before:absolute before:inset-x-0 before:top-0 before:h-1",
            toneAccent[tone],
          ),
        className,
      )}
    >
      <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
        {icon ? (
          tone ? (
            <span
              className={cn(
                "flex size-8 items-center justify-center rounded-lg [&>svg]:size-4",
                toneChip[tone],
              )}
            >
              {icon}
            </span>
          ) : (
            <span className="text-muted-foreground [&>svg]:size-4">{icon}</span>
          )
        ) : null}
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-semibold tracking-tight tabular-nums">{value}</div>
        {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
      </CardContent>
    </Card>
  );
}

/** Card with a title row (and optional action) above arbitrary content. */
export function SectionCard({
  id,
  title,
  description,
  action,
  className,
  contentClassName,
  children,
}: {
  id?: string;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
  contentClassName?: string;
  children: ReactNode;
}) {
  return (
    <Card id={id} className={cn("scroll-mt-8", className)}>
      <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
        <div className="min-w-0 flex-1 space-y-1.5">
          <CardTitle className="text-[17px] tracking-tight">{title}</CardTitle>
          {description ? <CardDescription>{description}</CardDescription> : null}
        </div>
        {action ? <div className="-my-1 flex shrink-0 items-center gap-2">{action}</div> : null}
      </CardHeader>
      <CardContent className={contentClassName}>{children}</CardContent>
    </Card>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-lg border border-dashed px-6 py-10 text-center",
        className
      )}
    >
      {icon ? (
        <div className="mb-3 flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground [&>svg]:size-5">
          {icon}
        </div>
      ) : null}
      <p className="text-sm font-medium text-foreground">{title}</p>
      {description ? (
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

/** Two-letter initials for avatar fallbacks. */
export function initials(value: string) {
  const words = value.trim().split(/[\s@._-]+/).filter(Boolean);
  if (words.length === 0) return "?";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

/** Open projects whose due date has passed. */
export function isOverdue(project: Pick<ProjectRecord, "status" | "due_on">, today = todayISO()) {
  return (
    Boolean(project.due_on) &&
    project.due_on! < today &&
    project.status !== "completed" &&
    project.status !== "cancelled"
  );
}

// ---------------------------------------------------------------- Client app look
// Shared with the iOS client app (FSSD-Client-App/src/components/ui.tsx).

/** Status colors on the dark hero card: neon = all good, amber = upcoming, rose = late, indigo = calm. */
export const heroStatus = {
  good: "#68ef3f",
  warn: "#fbbf24",
  bad: "#fb7185",
  calm: "#a5b4fc",
} as const;

/** Dark hero card: eyebrow, status pill, one big number, a caption, extras, and an optional white CTA. */
export function HeroCard({
  eyebrow,
  status,
  statusColor,
  value,
  caption,
  action,
  className,
  children,
}: {
  eyebrow: string;
  status: string;
  statusColor: string;
  value: string;
  caption: string;
  action?: { label: string; href: string; icon?: ReactNode };
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-5 rounded-3xl bg-neutral-900 p-6 text-neutral-50 shadow-xl shadow-black/15 dark:border dark:bg-neutral-800/70 dark:shadow-none",
        className,
      )}
    >
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[13px] font-semibold uppercase tracking-wide text-neutral-50/60">{eyebrow}</p>
          <span
            className="inline-flex min-w-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold"
            style={{ color: statusColor, backgroundColor: `${statusColor}29` }}
          >
            <span aria-hidden className="size-1.5 shrink-0 rounded-full" style={{ backgroundColor: statusColor }} />
            <span className="truncate">{status}</span>
          </span>
        </div>
        <p className="truncate text-4xl font-bold tracking-tight tabular-nums sm:text-[2.75rem] sm:leading-[1.1]">
          {value}
        </p>
        <p className="text-[13px] text-neutral-50/60">{caption}</p>
      </div>
      {children}
      {action ? (
        <Link
          href={action.href}
          className="mt-auto flex h-12 items-center justify-center gap-2 rounded-full bg-neutral-50 px-4 text-[15px] font-semibold text-neutral-900 transition-opacity hover:opacity-90 [&>svg]:size-[17px]"
        >
          {action.icon}
          <span className="truncate">{action.label}</span>
        </Link>
      ) : null}
    </div>
  );
}

/** Thin white-on-dark progress track for the hero card. */
export function HeroProgress({ percent, color = heroStatus.good }: { percent: number; color?: string }) {
  const value = Math.max(0, Math.min(100, percent));
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
      className="h-2 overflow-hidden rounded-full bg-neutral-50/15"
    >
      <div className="h-full rounded-full" style={{ width: `${value}%`, backgroundColor: color }} />
    </div>
  );
}

/** Tinted icon square used by feed rows, stat tiles, and contact rows. */
export function ToneIcon({
  icon,
  tone,
  size = "md",
  className,
}: {
  icon: ReactNode;
  tone: Tone;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center",
        size === "sm" && "size-8 rounded-lg [&>svg]:size-4",
        size === "md" && "size-9 rounded-[10px] [&>svg]:size-[18px]",
        size === "lg" && "size-11 rounded-xl [&>svg]:size-5",
        toneChip[tone],
        className,
      )}
    >
      {icon}
    </span>
  );
}

/** Compact stat tile; a row of them sits under a hero card. */
export function MiniStat({
  label,
  value,
  hint,
  icon,
  tone,
  href,
  className,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  icon: ReactNode;
  tone: Tone;
  href?: string;
  className?: string;
}) {
  const body = (
    <>
      <ToneIcon icon={icon} tone={tone} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-xs font-medium text-muted-foreground">{label}</span>
        <span className="block truncate text-[17px] font-semibold tracking-tight tabular-nums">{value}</span>
        {hint ? <span className="block truncate text-xs text-muted-foreground">{hint}</span> : null}
      </span>
    </>
  );
  const classes = cn(
    "flex items-center gap-3 rounded-2xl border bg-card p-3.5 text-card-foreground shadow-sm dark:shadow-none",
    href && "transition-colors hover:bg-muted/60",
    className,
  );
  return href ? (
    <Link href={href} className={classes}>
      {body}
    </Link>
  ) : (
    <div className={classes}>{body}</div>
  );
}

/** Quick stat tile from the app home: tinted icon on top, big number, label underneath. */
export function QuickStat({
  label,
  value,
  icon,
  tone,
  href,
}: {
  label: string;
  value: ReactNode;
  icon: ReactNode;
  tone: Tone;
  href?: string;
}) {
  const body = (
    <>
      <ToneIcon icon={icon} tone={tone} size="sm" />
      <span className="block">
        <span className="block text-xl font-semibold tracking-tight tabular-nums">{value}</span>
        <span className="block truncate text-xs text-muted-foreground">{label}</span>
      </span>
    </>
  );
  const classes =
    "flex flex-col gap-2.5 rounded-[18px] border bg-card p-3.5 text-card-foreground shadow-sm transition-colors dark:shadow-none sm:p-4";
  return href ? (
    <Link href={href} className={cn(classes, "hover:bg-muted/60")}>
      {body}
    </Link>
  ) : (
    <div className={classes}>{body}</div>
  );
}

/** Card with a colored status bar down its left edge. */
export function AccentCard({
  tone,
  href,
  className,
  children,
}: {
  tone: Tone;
  href?: string;
  className?: string;
  children: ReactNode;
}) {
  const classes = cn(
    "flex overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-sm dark:shadow-none",
    href && "transition-colors hover:bg-muted/60",
    className,
  );
  const body = (
    <>
      <span aria-hidden className={cn("w-1 shrink-0", toneSolid[tone])} />
      <div className="min-w-0 flex-1 space-y-3 p-4">{children}</div>
    </>
  );
  return href ? (
    <Link href={href} className={classes}>
      {body}
    </Link>
  ) : (
    <div className={classes}>{body}</div>
  );
}

/** Label + right-aligned detail above a group of rows (month, status group). */
export function GroupHeader({ label, detail }: { label: string; detail?: string }) {
  return (
    <div className="flex items-center justify-between gap-3 px-1">
      <p className="text-sm font-semibold">{label}</p>
      {detail ? <p className="text-xs tabular-nums text-muted-foreground">{detail}</p> : null}
    </div>
  );
}

/** Rounded card with a 17px title and a quiet "See all" link, as on the app home. */
export function ListCard({
  title,
  href,
  linkLabel = "See all",
  className,
  children,
}: {
  title: string;
  href?: string;
  linkLabel?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("overflow-hidden rounded-[20px] border bg-card text-card-foreground shadow-sm dark:shadow-none", className)}>
      <div className="flex items-center justify-between gap-3 px-5 pb-1.5 pt-5">
        <h2 className="text-[17px] font-semibold tracking-tight">{title}</h2>
        {href ? (
          <Link href={href} className="text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground">
            {linkLabel}
          </Link>
        ) : null}
      </div>
      {children}
    </div>
  );
}
