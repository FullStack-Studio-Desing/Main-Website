import type { NextRequest } from "next/server";
import { adminGate, fail, json, readBody, run, str, toFormData } from "@/lib/mobile/admin-http";
import { createPaymentGlobal, deletePayment, updatePaymentStatus } from "@/lib/portal/actions";
import { refundPayment } from "@/lib/portal/refund-actions";
import { listProjectOptions, loadInvoiceTokens } from "@/lib/portal/invoice-queries";
import { getClientBundle, listClientOptions, listInvoices, listPaymentMethods, listPayments } from "@/lib/portal/queries";
import { isUuid } from "@/lib/portal/validators";
import type { InvoiceListItem, PaymentListItem, PaymentMethodRecord } from "@/lib/portal/types";

/**
 * Admin Payments for the native app: the same lists, KPIs, and actions as /admin/payments
 * (src/app/admin/payments/page.tsx, PaymentList.tsx, PaymentForm.tsx, RefundDialog.tsx).
 *
 *   GET  /admin/payments                    invoices + payments + KPI summary
 *   GET  /admin/payments/options            client + project pickers (?clientId= adds its cards,
 *                                           &defaults=1 adds the client-page invoice defaults)
 *   GET  /admin/payments/cards?clientId=    a client's active cards on file
 *   POST /admin/payments                    record a payment (createPaymentGlobal)
 *   POST /admin/payments/<id>/status        { clientId, status } (updatePaymentStatus)
 *   POST /admin/payments/<id>/delete        { clientId } (deletePayment)
 *   POST /admin/payments/<id>/refund        { mode, amount?, reason? } (refundPayment)
 */

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ path?: string[] }> };

/** Cards for the invoice form picker, without the Mercado Pago ids. */
function cardOptions(methods: PaymentMethodRecord[]) {
  return methods.map((method) => ({
    id: method.id,
    brand: method.brand,
    last_four: method.last_four,
    exp_month: method.exp_month,
    exp_year: method.exp_year,
    is_default: method.is_default,
  }));
}

/** Same math as PaymentsView on the website. */
function summarize(invoices: InvoiceListItem[], payments: PaymentListItem[]) {
  const unpaid = invoices.filter((invoice) => invoice.status === "sent" || invoice.status === "failed");
  const kept = payments.filter((payment) => payment.status === "paid" || payment.status === "partially_refunded");
  const pending = payments.filter((payment) => payment.status === "pending");
  const refundedRows = payments.filter(
    (payment) => (payment.refunded_amount ?? 0) > 0 || payment.status === "refunded",
  );
  return {
    outstanding: unpaid.reduce((sum, invoice) => sum + invoice.amount, 0),
    unpaidCount: unpaid.length,
    collected: kept.reduce((sum, payment) => sum + payment.amount - (payment.refunded_amount ?? 0), 0),
    collectedCount: kept.length,
    pending: pending.reduce((sum, payment) => sum + payment.amount, 0),
    pendingCount: pending.length,
    refunded: refundedRows.reduce(
      (sum, payment) => sum + (payment.refunded_amount || (payment.status === "refunded" ? payment.amount : 0)),
      0,
    ),
    refundedCount: refundedRows.length,
  };
}

export async function GET(request: NextRequest, { params }: Ctx) {
  const who = await adminGate();
  if (who instanceof Response) return who;
  const path = (await params).path ?? [];
  const query = request.nextUrl.searchParams;

  if (path.length === 0) {
    const [invoicesResult, paymentsResult] = await Promise.all([listInvoices(), listPayments()]);
    if (!paymentsResult.ok) return fail("Payments could not be loaded.", 500);
    const invoices = invoicesResult.ok ? invoicesResult.data : [];
    // listInvoices does not map public_token; look the pay tokens up like InvoiceList does.
    const tokens = await loadInvoiceTokens(
      invoices.filter((invoice) => !invoice.public_token).map((invoice) => invoice.id),
    );
    return json({
      invoices: invoices.map((invoice) => {
        const token = invoice.public_token ?? tokens[invoice.id];
        return { ...invoice, public_token: undefined, pay_path: token ? `/pay/${token}` : null };
      }),
      invoicesPending: !invoicesResult.ok,
      payments: paymentsResult.data,
      summary: summarize(invoices, paymentsResult.data),
    });
  }

  if (path.length === 1 && path[0] === "options") {
    const clientId = query.get("clientId") ?? "";
    const scoped = isUuid(clientId);
    const [clientsResult, projects, methods, bundle] = await Promise.all([
      listClientOptions(),
      listProjectOptions(),
      scoped ? listPaymentMethods(clientId) : null,
      scoped && query.get("defaults") === "1" ? getClientBundle(clientId) : null,
    ]);
    if (!clientsResult.ok) return fail("Clients could not be loaded.", 500);
    const client = bundle?.ok ? bundle.data?.client : null;
    return json({
      clients: clientsResult.data,
      projects,
      cards: methods?.ok ? cardOptions(methods.data) : [],
      // The client page pre-fills the invoice with the plan retainer (ClientDetail.tsx).
      defaults: client
        ? { title: `${client.plan_name} retainer`, amount: client.monthly_amount || null }
        : null,
    });
  }

  if (path.length === 1 && path[0] === "cards") {
    const clientId = query.get("clientId") ?? "";
    if (!isUuid(clientId)) return fail("That client could not be found.", 404);
    const methods = await listPaymentMethods(clientId);
    if (!methods.ok) return fail("Cards could not be loaded.", 500);
    return json({ cards: cardOptions(methods.data) });
  }

  return fail("Not found.", 404);
}

export async function POST(request: NextRequest, { params }: Ctx) {
  const who = await adminGate();
  if (who instanceof Response) return who;
  const path = (await params).path ?? [];
  const body = await readBody(request);

  if (path.length === 0) {
    const form = toFormData({
      client_id: str(body.client_id),
      amount: str(body.amount),
      status: str(body.status),
      paid_on: str(body.paid_on),
      period_label: str(body.period_label),
      method: str(body.method),
      reference: str(body.reference),
      notes: str(body.notes),
    });
    return run(() => createPaymentGlobal(null, form), "Payment recorded.");
  }

  const [id, action] = path;
  if (path.length !== 2 || !isUuid(id)) return fail("Not found.", 404);
  const clientId = str(body.clientId);

  switch (action) {
    case "status": {
      if (!isUuid(clientId)) return fail("That payment could not be found.");
      const status = str(body.status);
      return run(async () => {
        await updatePaymentStatus(clientId, toFormData({ id, status }));
        return { notice: "Payment status updated." };
      });
    }
    case "delete":
      if (!isUuid(clientId)) return fail("That payment could not be found.");
      return run(async () => {
        await deletePayment(clientId, id);
        return { notice: "Payment deleted." };
      });
    case "refund":
      return run(() =>
        refundPayment(
          id,
          null,
          toFormData({ mode: str(body.mode) || "full", amount: str(body.amount), reason: str(body.reason) }),
        ),
      );
    default:
      return fail("Not found.", 404);
  }
}
