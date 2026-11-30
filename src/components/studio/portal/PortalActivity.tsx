import Link from "next/link";
import {
  BarChart3,
  CircleAlert,
  CreditCard,
  FileSignature,
  FileText,
  FolderKanban,
  LifeBuoy,
  type LucideIcon,
} from "lucide-react";
import { SectionCard } from "@/components/studio/ui";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/portal/format";
import type { AttentionItem, FeedItem, FeedKind } from "@/lib/portal/portal-activity";
import { cn } from "@/lib/utils";
import { toneChip, type Tone } from "@/components/studio/portal/tones";

const ATTENTION_LIMIT = 6;

const toneDot: Record<AttentionItem["tone"], string> = {
  urgent: "bg-destructive",
  action: "bg-amber-500",
  info: "bg-primary",
};

export function ActionCenter({ items }: { items: AttentionItem[] }) {
  if (items.length === 0) return null;
  const shown = items.slice(0, ATTENTION_LIMIT);
  return (
    <SectionCard
      className="mt-8"
      title="Needs your attention"
      description="Things the studio is waiting on, or new for you."
      contentClassName="px-0 pb-2"
    >
      <ul className="divide-y divide-border">
        {shown.map((item) => (
          <li key={item.id} className="flex items-center gap-4 px-6 py-3">
            <span
              aria-hidden
              className={cn("size-2 shrink-0 rounded-full", toneDot[item.tone])}
            />
            <div className="min-w-0 flex-1">
              <p
                className={cn(
                  "truncate text-sm font-medium",
                  item.tone === "urgent" ? "text-destructive" : "text-foreground",
                )}
              >
                {item.title}
              </p>
              <p className="truncate text-xs text-muted-foreground">{item.detail}</p>
            </div>
            <Button asChild size="sm" variant={item.tone === "info" ? "ghost" : "outline"}>
              <Link href={item.href}>{item.cta}</Link>
            </Button>
          </li>
        ))}
      </ul>
      {items.length > ATTENTION_LIMIT ? (
        <p className="px-6 pt-2 text-xs text-muted-foreground">
          {items.length - ATTENTION_LIMIT} more items below in your activity.
        </p>
      ) : null}
    </SectionCard>
  );
}

const feedIcons: Record<FeedKind, LucideIcon> = {
  update: FolderKanban,
  invoice: FileText,
  payment: CreditCard,
  ticket: LifeBuoy,
  report: BarChart3,
  contract: FileSignature,
};

const feedTone: Record<FeedKind, Tone> = {
  update: "sky",
  invoice: "amber",
  payment: "emerald",
  ticket: "violet",
  report: "sky",
  contract: "rose",
};

export function ActivityFeed({ items }: { items: FeedItem[] }) {
  return (
    <SectionCard
      title="Recent activity"
      description="Everything the studio has shared, billed, or answered."
      contentClassName="px-0 pb-2"
    >
      {items.length === 0 ? (
        <div className="flex items-center gap-3 px-6 pb-4 text-sm text-muted-foreground">
          <CircleAlert className="size-4" />
          Nothing yet. Activity will show up here as work moves.
        </div>
      ) : (
        <ol className="divide-y divide-border">
          {items.map((item) => {
            const Icon = feedIcons[item.kind];
            return (
              <li key={item.id}>
                <Link
                  href={item.href}
                  className="flex items-start gap-3 px-6 py-3 transition-colors hover:bg-muted/50"
                >
                  <span
                    className={cn(
                      "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg",
                      toneChip[feedTone[item.kind]],
                    )}
                  >
                    <Icon className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium text-foreground">{item.title}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {item.detail}
                    </span>
                  </span>
                  <time
                    dateTime={item.at}
                    className="shrink-0 text-xs tabular-nums text-muted-foreground"
                  >
                    {formatDate(item.at)}
                  </time>
                </Link>
              </li>
            );
          })}
        </ol>
      )}
    </SectionCard>
  );
}
