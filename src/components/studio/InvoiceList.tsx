import Link from "next/link";
import { chargeInvoice, voidInvoice } from "@/lib/portal/billing-actions";
import { formatDate, formatUsd } from "@/lib/portal/format";
import { loadInvoiceTokens } from "@/lib/portal/invoice-queries";
import type { InvoiceListItem, InvoiceRecord } from "@/lib/portal/types";
import { ConfirmForm } from "@/components/studio/ConfirmForm";
import { CopyPayLinkButton } from "@/components/studio/invoice/CopyPayLinkButton";
import { StatusBadge } from "@/components/studio/ui";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export function InvoiceActions({
  clientId,
  invoice,
  payPath,
}: {
  clientId: string;
  invoice: InvoiceRecord;
  payPath: string | null;
}) {
  const open = invoice.status === "draft" || invoice.status === "sent" || invoice.status === "failed";
  return (
    <div className="flex flex-wrap items-center gap-2">
      {payPath && invoice.status !== "void" ? (
        <CopyPayLinkButton path={payPath} label="" variant="ghost" size="icon" className="h-8 w-8" />
      ) : null}
      {open ? (
        <>
          <form
            action={async (formData) => {
              "use server";
              await chargeInvoice(clientId, invoice.id, formData);
            }}
          >
            <Button type="submit" size="sm">
              Charge card
            </Button>
          </form>
          <ConfirmForm
            action={async (formData) => {
              "use server";
              await voidInvoice(clientId, invoice.id, formData);
            }}
            message={`Void invoice ${invoice.number}?`}
            label="Void"
          />
        </>
      ) : null}
    </div>
  );
}

/** `/pay/<token>` for each invoice. queries.ts does not map public_token, so missing ones are looked up. */
export async function loadPayPaths(invoices: InvoiceRecord[]) {
  const missing = invoices.filter((invoice) => !invoice.public_token).map((invoice) => invoice.id);
  const tokens = await loadInvoiceTokens(missing);
  return (invoice: InvoiceRecord) => {
    const token = invoice.public_token ?? tokens[invoice.id];
    return token ? `/pay/${token}` : null;
  };
}

export async function InvoiceList({
  invoices,
  showCompany = false,
  adminActions = true,
}: {
  invoices: Array<InvoiceRecord | InvoiceListItem>;
  showCompany?: boolean;
  adminActions?: boolean;
}) {
  if (invoices.length === 0) {
    return <p className="text-sm text-muted-foreground">No invoices yet.</p>;
  }

  const payPathFor = await loadPayPaths(invoices);

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {invoices.map((invoice) => {
        const payPath = payPathFor(invoice);
        const payable = invoice.status === "sent" || invoice.status === "failed";
        const meta = [
          invoice.number,
          showCompany && "company_name" in invoice ? invoice.company_name : null,
          invoice.period_label,
          invoice.billing_type === "recurring" ? "Recurring" : "One-time",
          invoice.due_on ? `due ${formatDate(invoice.due_on)}` : null,
        ]
          .filter(Boolean)
          .join(" · ");

        const summary = (
          <>
            <p className="text-lg font-semibold tracking-tight text-foreground">
              {formatUsd(invoice.amount)}
            </p>
            <p className="mt-1 line-clamp-2 text-sm font-medium text-foreground">{invoice.title}</p>
            <p className="mt-2 text-sm text-muted-foreground">{meta}</p>
          </>
        );

        const open =
          invoice.status === "draft" || invoice.status === "sent" || invoice.status === "failed";
        const showAdminActions =
          adminActions && (Boolean(payPath && invoice.status !== "void") || open);
        const showPortalAction =
          !adminActions &&
          Boolean(payPath) &&
          (payable ||
            invoice.status === "paid" ||
            invoice.status === "refunded" ||
            invoice.status === "partially_refunded");
        const showActions = showAdminActions || showPortalAction;

        return (
          <Card key={invoice.id} className="flex flex-col">
            <CardContent className="flex flex-1 flex-col gap-4 p-5">
              <div className="flex items-start justify-between gap-3">
                {adminActions ? (
                  <Link
                    href={`/admin/invoices/${invoice.id}`}
                    className="-m-1 min-w-0 flex-1 rounded-md p-1 transition-colors hover:bg-muted/50"
                  >
                    {summary}
                  </Link>
                ) : (
                  <div className="min-w-0 flex-1">{summary}</div>
                )}
                <StatusBadge status={invoice.status} />
              </div>

              {showActions ? (
                <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-border pt-4">
                  {showAdminActions ? (
                    <InvoiceActions clientId={invoice.client_id} invoice={invoice} payPath={payPath} />
                  ) : payPath ? (
                    <Button asChild size="sm" variant={payable ? "default" : "outline"}>
                      <Link href={payPath}>
                        {payable ? `Pay ${formatUsd(invoice.amount)}` : "Receipt"}
                      </Link>
                    </Button>
                  ) : null}
                </div>
              ) : null}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
