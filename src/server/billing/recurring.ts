import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import { todayISO } from "@/lib/portal/format";
import { issueInvoice } from "@/server/billing/issue-invoice";
import { addDays, nextOccurrence, periodLabelFor, type RecurringFrequency } from "@/lib/portal/recurrence";

export { addDays, describeRule, nextOccurrence, periodLabelFor, type RecurringRule } from "@/lib/portal/recurrence";

export const RECURRING_MIGRATION = "supabase/migrations/20261204120000_recurring_invoices.sql";


export type RecurringInvoiceRecord = {
  id: string;
  client_id: string;
  project_id: string | null;
  payment_method_id: string | null;
  title: string;
  description: string | null;
  amount: number;
  currency: string;
  frequency: RecurringFrequency;
  day_of_month: number | null;
  day_of_week: number | null;
  due_days: number;
  charge_card: boolean;
  send_email: boolean;
  active: boolean;
  next_run_on: string;
  last_run_on: string | null;
  last_invoice_id: string | null;
  last_error: string | null;
  created_at: string;
};


export function isMissingRecurringSchema(error: { code?: string; message?: string } | null | undefined) {
  if (!error) return false;
  return error.code === "42P01" || error.code === "PGRST205" || error.code === "42703" || /recurring/i.test(error.message ?? "");
}

/** Schedules for one client, or every client's when clientId is omitted. Null when the table is missing. */
export async function listRecurringInvoices(
  db: SupabaseClient,
  clientId?: string,
): Promise<RecurringInvoiceRecord[] | null> {
  let query = db.from("recurring_invoices").select("*").order("active", { ascending: false }).order("next_run_on");
  if (clientId) query = query.eq("client_id", clientId);
  const res = await query;
  if (res.error) {
    if (!isMissingRecurringSchema(res.error)) console.error("[recurring] list failed", res.error.message);
    return null;
  }
  return (res.data ?? []).map((row) => ({ ...row, amount: Number(row.amount) })) as RecurringInvoiceRecord[];
}

/**
 * Issues one schedule's invoice for `runOn`. The schedule is claimed first by moving
 * next_run_on forward, so overlapping cron runs can't issue the same invoice twice.
 */
export async function runRecurringInvoice(db: SupabaseClient, schedule: RecurringInvoiceRecord, runOn: string) {
  const next = nextOccurrence(schedule, runOn, false);
  const claimed = await db
    .from("recurring_invoices")
    .update({ next_run_on: next })
    .eq("id", schedule.id)
    .eq("next_run_on", schedule.next_run_on)
    .eq("active", true)
    .select("id");
  if (claimed.error || !claimed.data?.length) return { skipped: true as const };

  const clientRes = await db.from("clients").select("id, email, company_name").eq("id", schedule.client_id).maybeSingle();
  if (clientRes.error || !clientRes.data) {
    await db.from("recurring_invoices").update({ last_error: "Client not found." }).eq("id", schedule.id);
    return { ok: false as const, error: "Client not found." };
  }

  const result = await issueInvoice(db, {
    client: clientRes.data,
    title: schedule.title,
    description: schedule.description,
    amount: schedule.amount,
    currency: schedule.currency,
    billing_type: "recurring",
    period_label: periodLabelFor(schedule, runOn),
    due_on: addDays(runOn, schedule.due_days),
    next_charge_on: next,
    payment_method_id: schedule.payment_method_id,
    project_id: schedule.project_id,
    created_by: null,
    recurring_id: schedule.id,
    charge_now: schedule.charge_card,
    send_email: schedule.send_email,
  });

  await db
    .from("recurring_invoices")
    .update({
      last_run_on: runOn,
      last_invoice_id: result.invoiceId,
      last_error: result.ok ? null : result.error.slice(0, 500),
    })
    .eq("id", schedule.id);
  return result.ok ? { ok: true as const, invoiceId: result.invoiceId } : { ok: false as const, error: result.error };
}

/** Daily cron: every active schedule whose day has come. Missed days (cron outage) catch up once. */
export async function runDueRecurringInvoices() {
  const db = createAdminClient();
  const today = todayISO();
  const due = await db.from("recurring_invoices").select("*").eq("active", true).lte("next_run_on", today);
  if (due.error) {
    if (isMissingRecurringSchema(due.error)) return { due: 0, issued: 0, failed: 0, note: `Run ${RECURRING_MIGRATION}.` };
    throw new Error(due.error.message);
  }
  let issued = 0;
  let failed = 0;
  for (const row of due.data ?? []) {
    const schedule = { ...row, amount: Number(row.amount) } as RecurringInvoiceRecord;
    try {
      // A schedule that fell behind issues today's invoice and jumps to its next date, not one per missed period.
      const result = await runRecurringInvoice(db, schedule, today);
      if ("skipped" in result) continue;
      if (result.ok) issued++;
      else failed++;
    } catch (error) {
      failed++;
      console.error("[recurring] run failed", schedule.id, error);
    }
  }
  return { due: due.data?.length ?? 0, issued, failed };
}
