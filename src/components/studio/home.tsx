// Home screen pieces from the client app (FSSD-Client-App/src/screens/OverviewScreen.tsx),
// shared by the portal overview and the admin dashboard.
import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronRight, CircleAlert, Sparkles, TrendingDown, TrendingUp, Zap, type LucideIcon } from "lucide-react";
import { toneTextClass, type Tone } from "@/components/studio/portal/tones";
import { cn } from "@/lib/utils";

/** Header band: the neon green of the sign-in button, with forest ink on top. */
export const BAND = "#68ef3f";
export const INK = "#122314";

export const plural = (count: number, noun: string) => `${count} ${noun}${count === 1 ? "" : "s"}`;

/** Neon band with a greeting and one headline; hero cards overlap its bottom edge. */
export function HomeBand({
  greeting,
  headline,
  subtitle,
  actions,
}: {
  greeting: string;
  headline: string;
  subtitle: string;
  /** Ink pills top-right (BandPill). */
  actions?: ReactNode;
}) {
  return (
    <header
      className="-mx-4 -mt-6 px-5 pb-24 pt-4 sm:mx-0 sm:mt-0 sm:rounded-3xl sm:px-8 sm:pt-6"
      style={{ backgroundColor: BAND, color: INK }}
    >
      {actions ? <div className="flex flex-wrap justify-end gap-2">{actions}</div> : null}
      <div className="mt-3.5 space-y-0.5">
        <p className="text-xl font-bold">{greeting}</p>
        <h1 className="text-[34px] font-extrabold leading-tight tracking-[-0.03em] sm:text-[40px]">{headline}</h1>
        <p className="text-sm font-medium" style={{ color: `${INK}b3` }}>
          {subtitle}
        </p>
      </div>
    </header>
  );
}

/** Dark-ink pill on the neon band. */
export function BandPill({ href, icon, label, ariaLabel }: { href: string; icon?: ReactNode; label: string; ariaLabel?: string }) {
  return (
    <Link
      href={href}
      aria-label={ariaLabel}
      className="inline-flex h-[34px] items-center gap-1.5 rounded-full px-3.5 text-[13px] font-bold transition-opacity hover:opacity-85 [&>svg]:size-[15px]"
      style={{ backgroundColor: INK, color: BAND }}
    >
      {icon}
      {label}
    </Link>
  );
}

/** Hero cards pulled up over the band: a swipeable row on phones, a grid from tablet up. */
export function HeroRow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "-mx-4 -mt-16 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-1.5 [scrollbar-width:none] sm:mx-0 sm:px-4 md:grid md:snap-none md:grid-cols-2 md:overflow-visible xl:grid-cols-3 [&::-webkit-scrollbar]:hidden",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function HeroShell({ href, className, children }: { href?: string; className?: string; children: ReactNode }) {
  const classes = cn(
    "flex w-[calc(100vw-56px)] max-w-sm shrink-0 snap-start flex-col justify-between gap-3 rounded-[20px] bg-card p-[18px] text-card-foreground shadow-[0_6px_14px_rgba(0,0,0,0.1)] dark:border dark:shadow-none md:w-auto md:max-w-none",
    className,
  );
  return href ? (
    <Link href={href} className={cn(classes, "transition-transform active:scale-[0.985]")}>
      {children}
    </Link>
  ) : (
    <div className={classes}>{children}</div>
  );
}

export function HeroTitle({ icon: Icon, tone, title, right }: { icon: LucideIcon; tone: Tone; title: string; right?: ReactNode }) {
  return (
    <div className="flex items-center gap-2.5">
      <Icon className={cn("size-[22px] shrink-0", toneTextClass[tone])} strokeWidth={2.4} />
      <h2 className="min-w-0 flex-1 truncate text-[17px] font-semibold">{title}</h2>
      {right}
    </div>
  );
}

export function BigNumber({ value, unit }: { value: string; unit?: string }) {
  return (
    <p className="flex items-end gap-1">
      <span className="text-[34px] font-extrabold leading-none tracking-[-0.03em] tabular-nums">{value}</span>
      {unit ? <span className="mb-0.5 text-sm text-muted-foreground">{unit}</span> : null}
    </p>
  );
}

export function MiniMetric({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div className="min-w-0 shrink space-y-px">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={cn("truncate text-sm font-bold tabular-nums", className)}>{value}</p>
    </div>
  );
}

export function Delta({ value }: { value: number }) {
  const up = value >= 0;
  const Icon = up ? TrendingUp : TrendingDown;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold",
        up ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" : "bg-rose-500/10 text-rose-600 dark:text-rose-400",
      )}
    >
      <Icon className="size-[13px]" />
      {up ? "+" : ""}
      {value}%
    </span>
  );
}

export type ActionTone = "urgent" | "action" | "info";

const actionLook: Record<ActionTone, { icon: LucideIcon; tone: Tone }> = {
  urgent: { icon: CircleAlert, tone: "rose" },
  action: { icon: Zap, tone: "amber" },
  info: { icon: Sparkles, tone: "sky" },
};

/** Big tappable "needs you" card: colored icon, title, detail, call to action. */
export function ActionCard({
  tone,
  title,
  detail,
  cta,
  href,
}: {
  tone: ActionTone;
  title: string;
  detail: string;
  cta: string;
  href: string;
}) {
  const look = actionLook[tone];
  const Icon = look.icon;
  return (
    <Link
      href={href}
      className="flex items-start gap-3.5 rounded-[20px] border bg-card p-[18px] text-card-foreground shadow-sm transition-colors hover:bg-muted/60 dark:shadow-none"
    >
      <Icon className={cn("mt-0.5 size-6 shrink-0", toneTextClass[look.tone])} strokeWidth={2.2} />
      <span className="min-w-0 flex-1 space-y-1">
        <span className={cn("block text-[17px] font-semibold leading-snug", tone === "urgent" && "text-destructive")}>
          {title}
        </span>
        <span className="line-clamp-2 block text-sm text-muted-foreground">{detail}</span>
        <span className={cn("block pt-0.5 text-xs font-bold", toneTextClass[look.tone])}>{cta}</span>
      </span>
      <ChevronRight className="size-[22px] shrink-0 self-center" />
    </Link>
  );
}

/** Row inside a ListCard: title + detail on the left, anything on the right. */
export function ListRow({
  href,
  title,
  detail,
  leading,
  trailing,
}: {
  href: string;
  title: ReactNode;
  detail?: ReactNode;
  leading?: ReactNode;
  trailing?: ReactNode;
}) {
  return (
    <Link href={href} className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-muted/60">
      {leading}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold">{title}</span>
        {detail ? <span className="block truncate text-xs text-muted-foreground">{detail}</span> : null}
      </span>
      {trailing ? <span className="flex shrink-0 flex-col items-end gap-1 text-right">{trailing}</span> : null}
    </Link>
  );
}
