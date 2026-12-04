"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { hasServiceRole } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { isSchemaError } from "@/lib/portal/errors";
import { formatDate, todayISO } from "@/lib/portal/format";
import { getSession, requireAdmin, requireClient } from "@/lib/portal/session";
import type { ActionState } from "@/lib/portal/types";
import { isUuid, parseInvoice } from "@/lib/portal/validators";
import { deleteCustomerCard } from "@/server/billing/customers";
import { sendInvoiceEmail } from "@/server/billing/invoice-mail";
import { saveCardForClient } from "@/server/billing/saved-cards";
import { mpConfigured } from "@/server/billing/mp";
import { chargeSavedMethod, issueInvoice, payUrlFor, siteOrigin } from "@/server/billing/issue-invoice";
import {
  RECURRING_MIGRATION,
  isMissingRecurringSchema,
  nextOccurrence,
  periodLabelFor,
  addDays,
  describeRule,
  type RecurringRule,
} from "@/server/billing/recurring";

function gateAdminError(session: Awaited<ReturnType<typeof requireAdmin>>): ActionState {
  if (session.kind === "unconfigured") return { error: "Supabase is not connected yet." };
  if (session.kind === "schema") return { error: "Run the portal SQL migration, then try again." };
  if (session.kind === "needs-promotion") {
    return { error: "This account is not an admin yet." };
  }
  return { error: "The portal is not ready yet." };
}

async function adminGate(): Promise<{ userId: string } | { error: string }> {
  const session = await requireAdmin();
  if (session.kind !== "ready") {
    const state = gateAdminError(session);
    return { error: state?.error ?? "The portal is not ready yet." };
  }
  return { userId: session.userId };
}

function safeDbError(error: { code?: string; message?: string } | null, fallback: string): ActionState {
  if (!error) return { error: fallback };
  console.error("[billing]", error.message ?? fallback);
  if (isSchemaError(error)) {
    return { error: "Run the CRM billing SQL migration, then try again." };
  }
  return { error: fallback };
}

function revalidateInvoicePaths(clientId: string, invoiceId?: string) {
  revalidatePath(`/admin/clients/${clientId}`);
  revalidatePath("/admin/invoices");
  if (invoiceId) revalidatePath(`/admin/invoices/${invoiceId}`);
  revalidatePath("/admin/payments");
  revalidatePath("/portal");
}

/** Optional project link, parsed here so validators.ts stays untouched. */
async function resolveProjectId(
  supabase: Awaited<ReturnType<typeof createClient>>,
  clientId: string,
  formData: FormData,
): Promise<{ value: string | null } | { error: string }> {
  const raw = String(formData.get("project_id") ?? "").trim();
  if (!raw) return { value: null };
  if (!isUuid(raw)) return { error: "Choose a valid project." };
  const project = await supabase
    .from("projects")
    .select("id")
    .eq("id", raw)
    .eq("client_id", clientId)
    .maybeSingle();
  if (project.error || !project.data) {
    return { error: "That project does not belong to this client." };
  }
  return { value: raw };
}

export async function createInvoice(
  clientId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const gate = await adminGate();
  if ("error" in gate) return gate;
  if (!isUuid(clientId)) return { error: "That client could not be found." };

  const parsed = parseInvoice(formData);
  if ("error" in parsed) return parsed;

  const supabase = await createClient();
  const clientRes = await supabase
    .from("clients")
    .select("id, email, company_name")
    .eq("id", clientId)
    .maybeSingle();
  if (clientRes.error) return safeDbError(clientRes.error, "The invoice could not be saved.");
  if (!clientRes.data) return { error: "That client could not be found." };

  const project = await resolveProjectId(supabase, clientId, formData);
  if ("error" in project) return project;

  const repeat = parseRepeat(formData);
  if ("error" in repeat) return repeat;
  const rule = repeat.value;
  const today = todayISO();

  // Recurring: save the schedule. "Start on the next date" skips this invoice; the cron sends the first one.
  let scheduleNotice = "";
  let recurringId: string | null = null;
  let sendNow = true;
  if (rule) {
    const firstRun = rule.start === "next" ? nextOccurrence(rule, today, true) : nextOccurrence(rule, today, false);
    sendNow = rule.start === "now" || firstRun === today;
    const saved = await supabase
      .from("recurring_invoices")
      .insert({
        client_id: clientId,
        project_id: project.value,
        payment_method_id: parsed.value.payment_method_id,
        title: parsed.value.title,
        description: parsed.value.description,
        amount: parsed.value.amount,
        currency: parsed.value.currency,
        frequency: rule.frequency,
        day_of_month: rule.day_of_month,
        day_of_week: rule.day_of_week,
        due_days: rule.due_days,
        charge_card: parsed.value.charge_now,
        send_email: parsed.value.send_email,
        // Sending today counts as today's run, so the schedule starts at the following date.
        next_run_on: sendNow ? nextOccurrence(rule, today, false) : firstRun,
        last_run_on: sendNow ? today : null,
        created_by: gate.userId,
      })
      .select("id, next_run_on")
      .single();
    if (saved.error || !saved.data) {
      if (isMissingRecurringSchema(saved.error)) return { error: `Run ${RECURRING_MIGRATION} in Supabase to turn on recurring invoices.` };
      return safeDbError(saved.error, "The recurring schedule could not be saved.");
    }
    recurringId = saved.data.id as string;
    scheduleNotice = ` ${describeRule(rule)}; next one on ${formatDate(saved.data.next_run_on as string)}.`;
    if (!sendNow) {
      revalidateInvoicePaths(clientId);
      return { notice: `Recurring invoice set up. ${describeRule(rule)}, first one on ${formatDate(firstRun)}.` };
    }
  }

  const result = await issueInvoice(supabase, {
    client: { id: clientId, email: clientRes.data.email, company_name: clientRes.data.company_name },
    title: parsed.value.title,
    description: parsed.value.description,
    amount: parsed.value.amount,
    currency: parsed.value.currency,
    billing_type: rule ? "recurring" : parsed.value.billing_type,
    period_label: parsed.value.period_label ?? (rule ? periodLabelFor(rule, today) : null),
    due_on: parsed.value.due_on ?? (rule ? addDays(today, rule.due_days) : null),
    next_charge_on: rule ? nextOccurrence(rule, today, false) : parsed.value.next_charge_on,
    payment_method_id: parsed.value.payment_method_id,
    project_id: project.value,
    created_by: gate.userId,
    recurring_id: recurringId,
    charge_now: parsed.value.charge_now,
    send_email: parsed.value.send_email,
  });

  if (recurringId && result.invoiceId) {
    await supabase
      .from("recurring_invoices")
      .update({ last_invoice_id: result.invoiceId, last_error: result.ok ? null : result.error.slice(0, 500) })
      .eq("id", recurringId);
  }
  if (!result.ok) {
    if (!result.invoiceId) return safeDbError(result.dbError ?? null, result.error);
    revalidateInvoicePaths(clientId, result.invoiceId);
    return { error: result.error };
  }

  revalidateInvoicePaths(clientId, result.invoiceId);
  redirect(`/admin/invoices/${result.invoiceId}?notice=${encodeURIComponent(result.notice + scheduleNotice)}`);
}

type RepeatRule = RecurringRule & { due_days: number; start: "now" | "next" };

/** The invoice form's "Repeat" fields. Null when the invoice doesn't repeat. */
function parseRepeat(formData: FormData): { value: RepeatRule | null } | { error: string } {
  const frequency = String(formData.get("repeat") ?? "none");
  if (frequency === "none" || !frequency) return { value: null };
  if (frequency !== "weekly" && frequency !== "monthly") return { error: "Choose how often the invoice repeats." };
  const dayOfMonth = Number(formData.get("repeat_day_of_month") ?? 1);
  const dayOfWeek = Number(formData.get("repeat_day_of_week") ?? 1);
  const dueDays = Number(formData.get("repeat_due_days") ?? 0);
  if (frequency === "monthly" && !(Number.isInteger(dayOfMonth) && dayOfMonth >= 1 && dayOfMonth <= 31)) {
    return { error: "Choose a day of the month between 1 and 31." };
  }
  if (frequency === "weekly" && !(Number.isInteger(dayOfWeek) && dayOfWeek >= 0 && dayOfWeek <= 6)) {
    return { error: "Choose a day of the week." };
  }
  if (!(Number.isInteger(dueDays) && dueDays >= 0 && dueDays <= 90)) return { error: "Choose when each invoice is due." };
  return {
    value: {
      frequency,
      day_of_month: frequency === "monthly" ? dayOfMonth : null,
      day_of_week: frequency === "weekly" ? dayOfWeek : null,
      due_days: dueDays,
      start: formData.get("repeat_start") === "next" ? "next" : "now",
    },
  };
}

/** Pause or resume a recurring invoice. Resuming skips dates that passed while it was paused. */
export async function setRecurringActive(clientId: string, recurringId: string, active: boolean, _formData?: FormData) {
  const gate = await adminGate();
  if ("error" in gate || !isUuid(clientId) || !isUuid(recurringId)) return;
  const supabase = await createClient();
  const update: Record<string, unknown> = { active };
  if (active) {
    const row = await supabase
      .from("recurring_invoices")
      .select("frequency, day_of_month, day_of_week, next_run_on")
      .eq("id", recurringId)
      .eq("client_id", clientId)
      .maybeSingle();
    const today = todayISO();
    if (row.data && (row.data.next_run_on as string) < today) update.next_run_on = nextOccurrence(row.data as RecurringRule, today, true);
  }
  await supabase.from("recurring_invoices").update(update).eq("id", recurringId).eq("client_id", clientId);
  revalidateInvoicePaths(clientId);
}

/** Stop a recurring invoice for good. Invoices it already created stay. */
export async function deleteRecurringInvoice(clientId: string, recurringId: string, _formData?: FormData) {
  const gate = await adminGate();
  if ("error" in gate || !isUuid(clientId) || !isUuid(recurringId)) return;
  const supabase = await createClient();
  await supabase.from("recurring_invoices").delete().eq("id", recurringId).eq("client_id", clientId);
  revalidateInvoicePaths(clientId);
}

export async function createInvoiceGlobal(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const clientId = String(formData.get("client_id") ?? "").trim();
  if (!isUuid(clientId)) return { error: "Choose a client for this invoice." };
  return createInvoice(clientId, _prev, formData);
}

export async function chargeInvoice(
  clientId: string,
  invoiceId: string,
  _formData?: FormData,
): Promise<ActionState> {
  const gate = await adminGate();
  if ("error" in gate) return gate;
  if (!isUuid(clientId) || !isUuid(invoiceId)) return { error: "That invoice could not be found." };

  const supabase = await createClient();
  const invoiceRes = await supabase
    .from("invoices")
    .select("*")
    .eq("id", invoiceId)
    .eq("client_id", clientId)
    .maybeSingle();
  if (invoiceRes.error) return safeDbError(invoiceRes.error, "The invoice could not be charged.");
  if (!invoiceRes.data) return { error: "That invoice could not be found." };
  if (invoiceRes.data.status === "paid") return { notice: "This invoice is already paid." };
  if (invoiceRes.data.status === "void") return { error: "This invoice was voided." };

  const charged = await chargeSavedMethod(supabase, {
    clientId,
    amount: Number(invoiceRes.data.amount),
    description: invoiceRes.data.title,
    externalReference: `invoice_${invoiceId}`,
    paymentMethodId: invoiceRes.data.payment_method_id,
    periodLabel: invoiceRes.data.period_label,
    invoiceId,
    projectId: (invoiceRes.data.project_id as string | null | undefined) ?? null,
  });

  if (!charged.ok) {
    await supabase
      .from("invoices")
      .update({ status: "failed", mp_order_id: charged.orderId ?? null })
      .eq("id", invoiceId);
    revalidateInvoicePaths(clientId, invoiceId);
    return { error: charged.message };
  }

  await supabase
    .from("invoices")
    .update({
      status: charged.status === "processed" ? "paid" : "sent",
      sent_at: invoiceRes.data.sent_at ?? new Date().toISOString(),
      paid_at: charged.status === "processed" ? new Date().toISOString() : null,
      mp_order_id: charged.orderId,
      payment_id: charged.paymentId,
      payment_method_id: charged.methodId,
    })
    .eq("id", invoiceId);

  if (charged.paymentId) {
    await supabase.from("payments").update({ invoice_id: invoiceId }).eq("id", charged.paymentId);
  }

  revalidateInvoicePaths(clientId, invoiceId);
  return {
    notice:
      charged.status === "processed"
        ? "Card on file charged successfully."
        : "Charge submitted. Waiting on Mercado Pago confirmation.",
  };
}

export async function voidInvoice(clientId: string, invoiceId: string, _formData?: FormData) {
  const gate = await adminGate();
  if ("error" in gate || !isUuid(clientId) || !isUuid(invoiceId)) return;
  const supabase = await createClient();
  await supabase
    .from("invoices")
    .update({ status: "void" })
    .eq("id", invoiceId)
    .eq("client_id", clientId)
    .neq("status", "paid");
  revalidateInvoicePaths(clientId, invoiceId);
}

/** Mark a draft as sent (or resend an open invoice) and email the pay link. */
export async function sendInvoice(
  clientId: string,
  invoiceId: string,
  _formData?: FormData,
): Promise<ActionState> {
  const gate = await adminGate();
  if ("error" in gate) return gate;
  if (!isUuid(clientId) || !isUuid(invoiceId)) return { error: "That invoice could not be found." };

  const supabase = await createClient();
  const [invoiceRes, clientRes] = await Promise.all([
    supabase.from("invoices").select("*").eq("id", invoiceId).eq("client_id", clientId).maybeSingle(),
    supabase.from("clients").select("email, company_name").eq("id", clientId).maybeSingle(),
  ]);
  if (invoiceRes.error) return safeDbError(invoiceRes.error, "The invoice could not be sent.");
  if (!invoiceRes.data || !clientRes.data) return { error: "That invoice could not be found." };
  const invoice = invoiceRes.data;
  if (invoice.status === "paid") return { error: "This invoice is already paid." };
  if (invoice.status === "void") return { error: "This invoice was voided." };

  if (invoice.status === "draft" || !invoice.sent_at) {
    const updated = await supabase
      .from("invoices")
      .update({
        status: invoice.status === "draft" ? "sent" : invoice.status,
        sent_at: invoice.sent_at ?? new Date().toISOString(),
      })
      .eq("id", invoiceId);
    if (updated.error) return safeDbError(updated.error, "The invoice could not be sent.");
  }

  const mailed = await sendInvoiceEmail({
    to: clientRes.data.email,
    companyName: clientRes.data.company_name,
    invoiceNumber: invoice.number,
    title: invoice.title,
    amount: Number(invoice.amount),
    billingType: invoice.billing_type,
    portalUrl: `${siteOrigin()}/portal`,
    payUrl: payUrlFor(invoice.public_token),
    dueOn: invoice.due_on,
    charged: false,
  });

  revalidateInvoicePaths(clientId, invoiceId);
  return mailed.ok
    ? { notice: `Invoice ${invoice.number} emailed to ${clientRes.data.email}.` }
    : { error: `Invoice marked sent, but email failed: ${mailed.message}` };
}

const MANUAL_METHODS = ["Bank transfer", "Zelle", "Cash", "Check", "Wire", "Other"] as const;

/** Record an off-platform payment (bank transfer, Zelle, cash) and close the invoice. */
export async function markInvoicePaidManually(
  clientId: string,
  invoiceId: string,
  method: string,
  reference: string,
  paidOn?: string,
): Promise<ActionState> {
  const gate = await adminGate();
  if ("error" in gate) return gate;
  if (!isUuid(clientId) || !isUuid(invoiceId)) return { error: "That invoice could not be found." };

  const methodLabel = method.trim().slice(0, 40);
  if (!methodLabel) return { error: "Choose how the client paid." };
  const referenceLabel = reference.trim().slice(0, 120) || null;
  const paidDate = paidOn && /^\d{4}-\d{2}-\d{2}$/.test(paidOn) ? paidOn : todayISO();

  const supabase = await createClient();
  const invoiceRes = await supabase
    .from("invoices")
    .select("*")
    .eq("id", invoiceId)
    .eq("client_id", clientId)
    .maybeSingle();
  if (invoiceRes.error) return safeDbError(invoiceRes.error, "The payment could not be recorded.");
  if (!invoiceRes.data) return { error: "That invoice could not be found." };
  const invoice = invoiceRes.data;
  if (invoice.status === "paid") return { notice: "This invoice is already paid." };
  if (invoice.status === "void") return { error: "This invoice was voided." };

  const inserted = await supabase
    .from("payments")
    .insert({
      client_id: clientId,
      invoice_id: invoiceId,
      ...(invoice.project_id ? { project_id: invoice.project_id } : {}),
      amount: Number(invoice.amount),
      currency: invoice.currency ?? "USD",
      status: "paid",
      paid_on: paidDate,
      period_label: invoice.period_label ?? null,
      method: methodLabel,
      reference: referenceLabel,
      notes: `Recorded manually for ${invoice.number}.`,
    })
    .select("id")
    .single();
  if (inserted.error || !inserted.data) {
    return safeDbError(inserted.error, "The payment could not be recorded.");
  }

  const updated = await supabase
    .from("invoices")
    .update({
      status: "paid",
      paid_at: new Date(`${paidDate}T12:00:00Z`).toISOString(),
      sent_at: invoice.sent_at ?? new Date().toISOString(),
      payment_id: inserted.data.id,
    })
    .eq("id", invoiceId);
  if (updated.error) return safeDbError(updated.error, "Payment saved, but the invoice was not updated.");

  revalidateInvoicePaths(clientId, invoiceId);
  return { notice: `Invoice ${invoice.number} marked paid (${methodLabel}).` };
}

/** Form wrapper for the "Mark paid" dialog. */
export async function markInvoicePaidManuallyForm(
  clientId: string,
  invoiceId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const method = String(formData.get("method") ?? "").trim();
  const other = String(formData.get("method_other") ?? "").trim();
  const label = method === "Other" ? other || "Other" : method;
  if (!(MANUAL_METHODS as readonly string[]).includes(method)) {
    return { error: "Choose how the client paid." };
  }
  return markInvoicePaidManually(
    clientId,
    invoiceId,
    label,
    String(formData.get("reference") ?? ""),
    String(formData.get("paid_on") ?? ""),
  );
}

/** Void that reports back, for the invoice detail page. */
export async function voidInvoiceWithResult(clientId: string, invoiceId: string): Promise<ActionState> {
  const gate = await adminGate();
  if ("error" in gate) return gate;
  if (!isUuid(clientId) || !isUuid(invoiceId)) return { error: "That invoice could not be found." };
  const supabase = await createClient();
  const updated = await supabase
    .from("invoices")
    .update({ status: "void" })
    .eq("id", invoiceId)
    .eq("client_id", clientId)
    .neq("status", "paid")
    .select("id");
  if (updated.error) return safeDbError(updated.error, "The invoice could not be voided.");
  revalidateInvoicePaths(clientId, invoiceId);
  if (!updated.data?.length) return { error: "Paid invoices cannot be voided." };
  return { notice: "Invoice voided. The pay link no longer accepts payments." };
}

export async function removePaymentMethod(
  clientId: string,
  methodId: string,
  _formData?: FormData,
): Promise<ActionState> {
  // One session read: requireAdmin() would redirect a signed-in client away before the owner check.
  const session = await getSession();
  const isAdmin = session.kind === "ready" && session.profile.role === "admin";
  const isOwner =
    session.kind === "ready" && session.profile.role === "client" && session.profile.client_id === clientId;
  if (!isAdmin && !isOwner) return { error: "You cannot change this payment method." };
  if (!isUuid(clientId) || !isUuid(methodId)) return { error: "That card could not be found." };

  const supabase = await createClient();
  const methodRes = await supabase
    .from("payment_methods")
    .select("*")
    .eq("id", methodId)
    .eq("client_id", clientId)
    .eq("status", "active")
    .maybeSingle();
  if (methodRes.error) return safeDbError(methodRes.error, "The card could not be removed.");
  if (!methodRes.data) return { error: "That card could not be found." };

  // Clients always keep a card on file; the studio can still remove the last one.
  const activeRes = await supabase
    .from("payment_methods")
    .select("id, created_at")
    .eq("client_id", clientId)
    .eq("status", "active")
    .order("created_at", { ascending: false });
  if (activeRes.error) return safeDbError(activeRes.error, "The card could not be removed.");
  const others = (activeRes.data ?? []).filter((row) => row.id !== methodId);
  if (!isAdmin && others.length === 0) {
    return { error: "Keep at least one card on file. Add another card before removing this one." };
  }

  if (mpConfigured()) {
    await deleteCustomerCard({
      customerId: methodRes.data.mp_customer_id,
      cardId: methodRes.data.mp_card_id,
    });
  }

  const updated = await supabase
    .from("payment_methods")
    .update({ status: "removed", is_default: false })
    .eq("id", methodId)
    .eq("client_id", clientId);
  if (updated.error) return safeDbError(updated.error, "The card could not be removed.");

  // Removing the default card makes the newest remaining card the default.
  if (methodRes.data.is_default && others[0]) {
    await supabase.from("payment_methods").update({ is_default: true }).eq("id", others[0].id).eq("client_id", clientId);
  }

  revalidatePath(`/admin/clients/${clientId}`);
  revalidatePath("/portal");
  return { notice: "Card removed." };
}

export async function savePortalPaymentMethod(input: {
  token: string;
  paymentMethodId: string;
  holderName?: string;
  identificationType?: "RFC" | "CURP";
  identificationNumber?: string;
}): Promise<ActionState> {
  const session = await requireClient();
  if (session.kind !== "ready" || !session.profile.client_id) {
    return { error: "Sign in to the client portal first." };
  }
  if (!mpConfigured()) {
    return { error: "Mercado Pago is not configured yet." };
  }
  if (!hasServiceRole()) {
    return { error: "Add SUPABASE_SERVICE_ROLE_KEY before saving cards on file." };
  }

  const token = input.token.trim();
  const paymentMethodId = input.paymentMethodId.trim();
  if (!/^[a-zA-Z0-9]{16,64}$/.test(token) || /^\d{13,19}$/.test(token)) {
    return { error: "The card could not be encrypted. Check the card fields and try again." };
  }
  if (!/^[a-z0-9_]{2,20}$/i.test(paymentMethodId)) {
    return { error: "That card brand is not supported." };
  }

  const clientId = session.profile.client_id;
  const saved = await saveCardForClient({
    clientId,
    token,
    paymentMethodId,
    holderName: input.holderName,
    identificationType: input.identificationType,
    identificationNumber: input.identificationNumber,
  });
  if (!saved.ok) return { error: saved.message };

  revalidatePath("/portal");
  revalidatePath(`/admin/clients/${clientId}`);
  return { notice: "Card saved on file with Mercado Pago." };
}
