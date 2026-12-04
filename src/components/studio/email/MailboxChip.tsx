import { isMailbox, mailboxInfo } from "@/lib/email/mailboxes";
import { cn } from "@/lib/utils";

const tones: Record<string, string> = {
  tech: "bg-violet-500/15 text-violet-700 dark:text-violet-300",
  sales: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  info: "bg-sky-500/15 text-sky-700 dark:text-sky-300",
};

/** Small colored chip naming the studio mailbox (Tech, Sales, Info). */
export function MailboxChip({ mailbox, className }: { mailbox: string | null; className?: string }) {
  if (!mailbox || !isMailbox(mailbox)) return null;
  return (
    <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold", tones[mailbox], className)}>
      {mailboxInfo(mailbox).label}
    </span>
  );
}

const statusTones: Record<string, string> = {
  sent: "bg-slate-500/15 text-slate-700 dark:text-slate-300",
  delivered: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  opened: "bg-sky-500/15 text-sky-700 dark:text-sky-300",
  delayed: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  bounced: "bg-rose-500/15 text-rose-700 dark:text-rose-300",
  failed: "bg-rose-500/15 text-rose-700 dark:text-rose-300",
  complained: "bg-rose-500/15 text-rose-700 dark:text-rose-300",
};

const statusLabels: Record<string, string> = {
  sent: "Sent",
  delivered: "Delivered",
  opened: "Opened",
  delayed: "Delayed",
  bounced: "Bounced",
  failed: "Failed",
  complained: "Marked as spam",
};

/** Delivery status of an outgoing email, updated by Resend webhooks. */
export function DeliveryChip({ status }: { status: string }) {
  const label = statusLabels[status];
  if (!label) return null;
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold", statusTones[status])}>
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
}
