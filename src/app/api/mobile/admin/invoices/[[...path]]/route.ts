import type { NextRequest } from "next/server";
import { adminGate, fail, isRedirect, json, readBody, run, str, toFormData } from "@/lib/mobile/admin-http";
import {
  chargeInvoice,
  createInvoiceGlobal,
  markInvoicePaidManuallyForm,
  sendInvoice,
  voidInvoiceWithResult,
} from "@/lib/portal/billing-actions";
import { getInvoiceDetail } from "@/lib/portal/invoice-queries";
import { isUuid } from "@/lib/portal/validators";

/**
 * Admin invoices for the native app: /admin/invoices/[id] and the New invoice form.
 *
 *   GET  /admin/invoices/<id>             getInvoiceDetail + pay/PDF paths
 *   POST /admin/invoices                  createInvoiceGlobal → { id, notice }
 *   POST /admin/invoices/<id>/send        { clientId } sendInvoice
 *   POST /admin/invoices/<id>/charge      { clientId } chargeInvoice
 *   POST /admin/invoices/<id>/mark-paid   { clientId, method, method_other?, reference?, paid_on? }
 *   POST /admin/invoices/<id>/void        { clientId } voidInvoiceWithResult
 */

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ path?: string[] }> };

/** createInvoice ends with redirect(`/admin/invoices/<id>?notice=…`); read the id and notice back out. */
function createdInvoice(error: unknown) {
  const digest = String((error as { digest?: unknown }).digest ?? "");
  const destination = digest.split(";").slice(2, -2).join(";");
  const url = new URL(destination, "https://app.local");
  const id = url.pathname.split("/").pop() ?? "";
  return { id: isUuid(id) ? id : null, notice: url.searchParams.get("notice") ?? "Invoice saved." };
}

export async function GET(_request: NextRequest, { params }: Ctx) {
  const who = await adminGate();
  if (who instanceof Response) return who;
  const path = (await params).path ?? [];
  if (path.length !== 1 || !isUuid(path[0])) return fail("Not found.", 404);

  const result = await getInvoiceDetail(path[0]);
  if (!result.ok) {
    return fail(
      result.reason === "schema" ? "Run the billing migration in Supabase to enable invoices." : "The invoice could not be loaded.",
      500,
    );
  }
  if (!result.data) return fail("That invoice could not be found.", 404);

  const { invoice, client, project, payments, hasCardOnFile } = result.data;
  const token = invoice.public_token;
  return json({
    invoice: { ...invoice, public_token: undefined },
    client,
    project,
    payments,
    hasCardOnFile,
    payPath: token ? `/pay/${token}` : null,
    // /api/pay/<token>/pdf 404s for drafts.
    pdfPath: token && invoice.status !== "draft" ? `/api/pay/${token}/pdf` : null,
  });
}

export async function POST(request: NextRequest, { params }: Ctx) {
  const who = await adminGate();
  if (who instanceof Response) return who;
  const path = (await params).path ?? [];
  const body = await readBody(request);

  if (path.length === 0) {
    const form = toFormData({
      client_id: str(body.client_id),
      project_id: str(body.project_id),
      title: str(body.title),
      amount: str(body.amount),
      billing_type: str(body.billing_type),
      period_label: str(body.period_label),
      due_on: str(body.due_on),
      next_charge_on: str(body.next_charge_on),
      payment_method_id: str(body.payment_method_id),
      description: str(body.description),
      charge_now: body.charge_now === true,
      send_email: body.send_email === true,
    });
    try {
      const result = await createInvoiceGlobal(null, form);
      if (result?.error) return fail(result.error);
      return json({ ok: true, ...(result ?? {}) });
    } catch (error) {
      if (isRedirect(error)) return json({ ok: true, ...createdInvoice(error) });
      console.error("[mobile/admin/invoices] create failed", error);
      return fail("Something went wrong. Try again.", 500);
    }
  }

  const [id, action] = path;
  if (path.length !== 2 || !isUuid(id)) return fail("Not found.", 404);
  const clientId = str(body.clientId);
  if (!isUuid(clientId)) return fail("That invoice could not be found.");

  switch (action) {
    case "send":
      return run(() => sendInvoice(clientId, id));
    case "charge":
      return run(() => chargeInvoice(clientId, id));
    case "mark-paid":
      return run(() =>
        markInvoicePaidManuallyForm(
          clientId,
          id,
          null,
          toFormData({
            method: str(body.method),
            method_other: str(body.method_other),
            reference: str(body.reference),
            paid_on: str(body.paid_on),
          }),
        ),
      );
    case "void":
      return run(() => voidInvoiceWithResult(clientId, id));
    default:
      return fail("Not found.", 404);
  }
}
