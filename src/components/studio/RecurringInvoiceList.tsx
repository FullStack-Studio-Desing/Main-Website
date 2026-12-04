import Link from "next/link";
import { Pause, Play, Repeat } from "lucide-react";
import { deleteRecurringInvoice, setRecurringActive } from "@/lib/portal/billing-actions";
import { formatDate, formatUsd } from "@/lib/portal/format";
import { describeRule } from "@/lib/portal/recurrence";
import type { RecurringInvoiceRecord } from "@/server/billing/recurring";
import { ConfirmForm } from "@/components/studio/ConfirmForm";
import { EmptyState, ToneIcon } from "@/components/studio/ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

/** Recurring invoice schedules with pause, resume, and stop. `companies` adds the client name (all-clients list). */
export function RecurringInvoiceList({
  schedules,
  companies,
  emptyHint = "Turn on “Make it recurring” when you create an invoice.",
}: {
  schedules: RecurringInvoiceRecord[] | null;
  companies?: Record<string, string>;
  emptyHint?: string;
}) {
  if (schedules === null) {
    return (
      <p className="text-sm text-muted-foreground">
        Run <code className="font-mono text-[13px]">supabase/migrations/20261204120000_recurring_invoices.sql</code> in Supabase to turn on recurring invoices.
      </p>
    );
  }
  if (schedules.length === 0) {
    return <EmptyState icon={<Repeat />} title="No recurring invoices" description={emptyHint} />;
  }

  return (
    <div className="divide-y overflow-hidden rounded-[20px] border bg-card text-card-foreground shadow-sm dark:shadow-none">
      {schedules.map((schedule) => {
        const company = companies?.[schedule.client_id];
        const how = [schedule.charge_card ? "Charges card" : null, schedule.send_email ? "Emails client" : null]
          .filter(Boolean)
          .join(" · ") || "Saved as draft";
        return (
          <div key={schedule.id} className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="flex min-w-0 flex-1 items-center gap-3 px-5 py-3.5">
              <ToneIcon icon={<Repeat />} tone={schedule.active ? "violet" : "slate"} />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className="truncate text-sm font-semibold">
                    {company ? (
                      <Link href={`/admin/clients/${schedule.client_id}#billing`} className="hover:underline">
                        {company}
                      </Link>
                    ) : null}
                    {company ? " · " : ""}
                    {schedule.title}
                  </span>
                  {!schedule.active ? <Badge variant="secondary">Paused</Badge> : null}
                </span>
                <span className="block text-xs text-muted-foreground sm:truncate">
                  {describeRule(schedule)} · {schedule.active ? `next ${formatDate(schedule.next_run_on)}` : "paused"} · {how}
                </span>
                {schedule.last_error ? (
                  <span className="block truncate text-xs font-medium text-destructive">Last run failed: {schedule.last_error}</span>
                ) : schedule.last_run_on ? (
                  <span className="block truncate text-xs text-muted-foreground">Last sent {formatDate(schedule.last_run_on)}</span>
                ) : null}
              </span>
              <span className="shrink-0 text-sm font-semibold tabular-nums">{formatUsd(schedule.amount)}</span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 px-5 pb-3.5 sm:pb-0 sm:pl-0 sm:pr-4">
              <form action={setRecurringActive.bind(null, schedule.client_id, schedule.id, !schedule.active)}>
                <Button type="submit" variant="ghost" size="sm">
                  {schedule.active ? <Pause /> : <Play />}
                  {schedule.active ? "Pause" : "Resume"}
                </Button>
              </form>
              <ConfirmForm
                action={deleteRecurringInvoice.bind(null, schedule.client_id, schedule.id)}
                message={`Stop “${schedule.title}”? No more invoices will be created. Invoices already sent stay.`}
                label="Stop"
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
