import "server-only";
import { randomUUID } from "crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { todayISO } from "@/lib/portal/format";
import { isUuid } from "@/lib/portal/validators";
import { createTokenFromSavedCard } from "@/server/billing/customers";
import { sendInvoiceEmail } from "@/server/billing/invoice-mail";
import { mpConfigured } from "@/server/billing/mp";
import { createCardCharge } from "@/server/billing/orders";

/**
 * Creating, charging, and emailing an invoice. Shared by the admin actions (signed-in client,
 * RLS applies) and the recurring-invoice cron (service-role client).
 */

type Db = SupabaseClient;

export function nextInvoiceNumber() {
  const stamp = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
    .format(new Date())
    .replace(/-/g, "");
  return `INV-${stamp}-${randomUUID().slice(0, 6).toUpperCase()}`;
}

export function siteOrigin() {
  return (
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
    "http://localhost:3000"
  );
}

export function payUrlFor(token: unknown) {
  return typeof token === "string" && /^[a-f0-9]{32,64}$/.test(token)
    ? `${siteOrigin()}/pay/${token}`
    : null;
}

async function loadDefaultPaymentMethod(db: Db, clientId: string, preferredId?: string | null) {
  if (preferredId && isUuid(preferredId)) {
    const preferred = await db
      .from("payment_methods")
      .select("*")
      .eq("id", preferredId)
      .eq("client_id", clientId)
      .eq("status", "active")
      .maybeSingle();
    if (preferred.data) return preferred.data;
  }
  const fallback = await db
    .from("payment_methods")
    .select("*")
    .eq("client_id", clientId)
    .eq("status", "active")
    .order("is_default", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return fallback.data ?? null;
}

export async function chargeSavedMethod(
  db: Db,
  input: {
    clientId: string;
    amount: number;
    description: string;
    externalReference: string;
    paymentMethodId?: string | null;
    periodLabel?: string | null;
    invoiceId?: string | null;
    projectId?: string | null;
  },
) {
  if (!mpConfigured()) {
    return {
      ok: false as const,
      message: "Add MP_ACCESS_TOKEN and MP_PUBLIC_KEY in .env.local.",
      orderId: undefined as string | undefined,
    };
  }

  const clientRes = await db
    .from("clients")
    .select("email, contact_name, mp_customer_id, tax_id_type, tax_id_number")
    .eq("id", input.clientId)
    .maybeSingle();
  if (clientRes.error || !clientRes.data) {
    return {
      ok: false as const,
      message: "That client could not be found.",
      orderId: undefined as string | undefined,
    };
  }

  const method = await loadDefaultPaymentMethod(db, input.clientId, input.paymentMethodId);
  if (!method) {
    return {
      ok: false as const,
      message: "This client has no card on file. Ask them to add one in the portal first.",
      orderId: undefined as string | undefined,
    };
  }

  const tokenized = await createTokenFromSavedCard({ cardId: method.mp_card_id });
  if (!tokenized.ok) {
    return { ok: false as const, message: tokenized.message, orderId: undefined as string | undefined };
  }

  const brand = typeof method.brand === "string" && method.brand ? method.brand : "visa";
  const outcome = await createCardCharge({
    amount: input.amount,
    description: input.description,
    externalReference: input.externalReference,
    token: tokenized.token,
    paymentMethodId: brand,
    email: clientRes.data.email,
    customerId: method.mp_customer_id,
    identificationType: (clientRes.data.tax_id_type as "RFC" | "CURP" | null) ?? null,
    identificationNumber: clientRes.data.tax_id_number,
    idempotencyKey: randomUUID(),
  });

  if (!outcome.ok) {
    return { ok: false as const, message: outcome.message, orderId: outcome.id };
  }

  const paidOn = todayISO();
  const paymentInsert = await db
    .from("payments")
    .insert({
      client_id: input.clientId,
      amount: input.amount,
      currency: "USD",
      status: outcome.status === "processed" ? "paid" : "pending",
      paid_on: outcome.status === "processed" ? paidOn : null,
      period_label: input.periodLabel ?? null,
      method: "Mercado Pago",
      reference: outcome.id || null,
      notes: outcome.message,
      mp_order_id: outcome.id || null,
      charge_currency: outcome.charge?.currency ?? null,
      charge_amount: outcome.charge?.amount ?? null,
      fx_rate: outcome.charge?.rate ?? null,
      ...(input.invoiceId ? { invoice_id: input.invoiceId } : {}),
      ...(input.projectId ? { project_id: input.projectId } : {}),
    })
    .select("id")
    .single();

  if (paymentInsert.error || !paymentInsert.data) {
    return {
      ok: false as const,
      message: "Mercado Pago charged, but the payment row could not be saved.",
      orderId: outcome.id,
    };
  }

  return {
    ok: true as const,
    status: outcome.status,
    orderId: outcome.id,
    paymentId: paymentInsert.data.id as string,
    message: outcome.message,
    methodId: method.id as string,
  };
}

export type IssueInvoiceInput = {
  client: { id: string; email: string; company_name: string };
  title: string;
  description: string | null;
  amount: number;
  currency: string;
  billing_type: "one_time" | "recurring";
  period_label: string | null;
  due_on: string | null;
  next_charge_on: string | null;
  payment_method_id: string | null;
  project_id: string | null;
  created_by: string | null;
  /** Set when a recurring schedule created this invoice. */
  recurring_id?: string | null;
  charge_now: boolean;
  send_email: boolean;
};

export type IssueInvoiceResult =
  | { ok: true; invoiceId: string; number: string; notice: string }
  | { ok: false; invoiceId: string | null; error: string; dbError?: { code?: string; message?: string } | null };

/** Saves the invoice, then charges the card and/or emails the client as asked. */
export async function issueInvoice(db: Db, input: IssueInvoiceInput): Promise<IssueInvoiceResult> {
  const number = nextInvoiceNumber();
  const insert = await db
    .from("invoices")
    .insert({
      client_id: input.client.id,
      payment_method_id: input.payment_method_id,
      number,
      title: input.title,
      description: input.description,
      amount: input.amount,
      currency: input.currency,
      billing_type: input.billing_type,
      status: "draft",
      period_label: input.period_label,
      due_on: input.due_on,
      next_charge_on: input.next_charge_on,
      ...(input.project_id ? { project_id: input.project_id } : {}),
      ...(input.recurring_id ? { recurring_id: input.recurring_id } : {}),
      created_by: input.created_by,
    })
    .select("id, public_token")
    .single();

  if (insert.error || !insert.data) {
    return { ok: false, invoiceId: null, error: "The invoice could not be saved.", dbError: insert.error };
  }

  const invoiceId = insert.data.id as string;
  const payUrl = payUrlFor(insert.data.public_token);
  const email = (charged: boolean) =>
    sendInvoiceEmail({
      to: input.client.email,
      companyName: input.client.company_name,
      invoiceNumber: number,
      title: input.title,
      amount: input.amount,
      billingType: input.billing_type,
      portalUrl: `${siteOrigin()}/portal`,
      payUrl,
      dueOn: input.due_on,
      charged,
    });

  if (input.charge_now) {
    const charged = await chargeSavedMethod(db, {
      clientId: input.client.id,
      amount: input.amount,
      description: input.title,
      externalReference: `invoice_${invoiceId}`,
      paymentMethodId: input.payment_method_id,
      periodLabel: input.period_label,
      invoiceId,
      projectId: input.project_id,
    });

    if (!charged.ok) {
      await db
        .from("invoices")
        .update({ status: "failed", sent_at: new Date().toISOString(), mp_order_id: charged.orderId ?? null })
        .eq("id", invoiceId);
      return { ok: false, invoiceId, error: charged.message };
    }

    await db
      .from("invoices")
      .update({
        status: charged.status === "processed" ? "paid" : "sent",
        sent_at: new Date().toISOString(),
        paid_at: charged.status === "processed" ? new Date().toISOString() : null,
        mp_order_id: charged.orderId,
        payment_id: charged.paymentId,
        payment_method_id: charged.methodId,
      })
      .eq("id", invoiceId);

    if (charged.paymentId) {
      await db.from("payments").update({ invoice_id: invoiceId }).eq("id", charged.paymentId);
    }
    if (input.send_email) await email(charged.status === "processed");

    return {
      ok: true,
      invoiceId,
      number,
      notice:
        charged.status === "processed"
          ? `Invoice ${number} charged on the card on file.`
          : `Invoice ${number} sent. Mercado Pago is still confirming the charge.`,
    };
  }

  if (input.send_email) {
    const mailed = await email(false);
    await db.from("invoices").update({ status: "sent", sent_at: new Date().toISOString() }).eq("id", invoiceId);
    return {
      ok: true,
      invoiceId,
      number,
      notice: mailed.ok
        ? `Invoice ${number} emailed to ${input.client.email}.`
        : `Invoice ${number} marked sent, but email failed: ${mailed.message}`,
    };
  }

  return { ok: true, invoiceId, number, notice: `Invoice ${number} saved as a draft.` };
}
