import type { Metadata } from "next";
import { CircleCheck, Clock, FileText, Undo2 } from "lucide-react";
import { Blocked, PreviewNote, QueryError } from "@/components/studio/Blocked";
import { FormDialog } from "@/components/studio/FormDialog";
import { GlobalPaymentForm } from "@/components/studio/GlobalPaymentForm";
import { HashTabs } from "@/components/studio/HashTabs";
import { InvoiceForm } from "@/components/studio/InvoiceForm";
import { InvoiceList } from "@/components/studio/InvoiceList";
import { PaymentList } from "@/components/studio/PaymentList";
import { RecurringInvoiceList } from "@/components/studio/RecurringInvoiceList";
import { listRecurringInvoices, type RecurringInvoiceRecord } from "@/server/billing/recurring";
import { createClient } from "@/lib/supabase/server";
import { PageIntro, StatCard } from "@/components/studio/ui";
import { TabsContent } from "@/components/ui/tabs";
import { createPaymentGlobal } from "@/lib/portal/actions";
import { createInvoiceGlobal } from "@/lib/portal/billing-actions";
import { formatUsd } from "@/lib/portal/format";
import { listProjectOptions, type ProjectOption } from "@/lib/portal/invoice-queries";
import { listClientOptions, listInvoices, listPayments } from "@/lib/portal/queries";
import {
  sampleClientOptions,
  sampleInvoices,
  samplePayments,
  showPreview,
} from "@/lib/portal/sample";
import { requireAdmin } from "@/lib/portal/session";
import type { InvoiceListItem, PaymentListItem } from "@/lib/portal/types";

export const metadata: Metadata = {
  title: "Payments · FullStack Studio",
};

type ClientOption = { id: string; company_name: string };

export default async function AdminPaymentsPage() {
  const session = await requireAdmin();

  if (session.kind !== "ready") {
    if (session.kind === "unconfigured" && showPreview()) {
      return (
        <>
          <Blocked session={session} />
          <PreviewNote />
          <div className="mt-12">
            <PaymentsView
              invoices={sampleInvoices()}
              payments={samplePayments()}
              clients={sampleClientOptions()}
              projects={[]}
            />
          </div>
        </>
      );
    }
    return <Blocked session={session} />;
  }

  const [invoicesResult, paymentsResult, clientsResult, projects, recurring] = await Promise.all([
    listInvoices(),
    listPayments(),
    listClientOptions(),
    listProjectOptions(),
    createClient().then((db) => listRecurringInvoices(db)).catch(() => null),
  ]);
  if (!paymentsResult.ok) return <QueryError reason={paymentsResult.reason} />;
  if (!clientsResult.ok) return <QueryError reason={clientsResult.reason} />;

  return (
    <PaymentsView
      invoices={invoicesResult.ok ? invoicesResult.data : []}
      invoicesPending={!invoicesResult.ok}
      payments={paymentsResult.data}
      clients={clientsResult.data.length ? clientsResult.data : sampleClientOptions()}
      projects={projects}
      recurring={recurring}
    />
  );
}

function PaymentsView({
  invoices,
  invoicesPending = false,
  payments,
  clients,
  projects,
  recurring = [],
}: {
  invoices: InvoiceListItem[];
  invoicesPending?: boolean;
  payments: PaymentListItem[];
  clients: ClientOption[];
  projects: ProjectOption[];
  recurring?: RecurringInvoiceRecord[] | null;
}) {
  const unpaid = invoices.filter((invoice) => invoice.status === "sent" || invoice.status === "failed");
  const outstanding = unpaid.reduce((sum, invoice) => sum + invoice.amount, 0);

  // Collected is net of refunds; refunded counts full and partial refunds.
  const kept = payments.filter(
    (payment) => payment.status === "paid" || payment.status === "partially_refunded",
  );
  const collected = kept.reduce(
    (sum, payment) => sum + payment.amount - (payment.refunded_amount ?? 0),
    0,
  );
  const pending = payments.filter((payment) => payment.status === "pending");
  const pendingTotal = pending.reduce((sum, payment) => sum + payment.amount, 0);
  const refundedRows = payments.filter(
    (payment) => (payment.refunded_amount ?? 0) > 0 || payment.status === "refunded",
  );
  const refunded = refundedRows.reduce(
    (sum, payment) =>
      sum + (payment.refunded_amount || (payment.status === "refunded" ? payment.amount : 0)),
    0,
  );
  const plural = (count: number, noun: string) => `${count} ${noun}${count === 1 ? "" : "s"}`;

  const tabs = [
    { value: "invoices", label: "Invoices", count: invoices.length || undefined },
    { value: "recurring", label: "Recurring", count: recurring?.filter((schedule) => schedule.active).length || undefined },
    { value: "history", label: "Payments", count: payments.length || undefined },
  ];

  return (
    <div className="space-y-6">
      <PageIntro
        eyebrow="CRM"
        title="Payments"
        lede="Invoices and money in across every client. Every invoice gets a private pay link the client can open without logging in."
        action={
          <>
            <FormDialog
              key={`payment-${payments.length}`}
              hash="record"
              trigger="Record payment"
              title="Record payment"
              description="Pick a client, then file the amount. You land on their page after saving."
            >
              <GlobalPaymentForm action={createPaymentGlobal} clients={clients} />
            </FormDialog>
            <FormDialog
              key={`invoice-${invoices.length}`}
              hash="new-invoice"
              trigger="New invoice"
              title="New invoice"
              description="Email the pay link, charge the card on file now, or both."
            >
              <InvoiceForm action={createInvoiceGlobal} clients={clients} projects={projects} />
            </FormDialog>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Outstanding"
          value={invoicesPending ? "—" : formatUsd(outstanding)}
          hint={invoicesPending ? "Invoices table not installed" : plural(unpaid.length, "unpaid invoice")}
          icon={<FileText />}
        />
        <StatCard
          label="Collected"
          value={formatUsd(collected)}
          hint={plural(kept.length, "payment")}
          icon={<CircleCheck />}
        />
        <StatCard
          label="Pending"
          value={formatUsd(pendingTotal)}
          hint={plural(pending.length, "payment")}
          icon={<Clock />}
        />
        <StatCard
          label="Refunded"
          value={formatUsd(refunded)}
          hint={plural(refundedRows.length, "payment")}
          icon={<Undo2 />}
        />
      </div>

      <HashTabs tabs={tabs} defaultValue="invoices">
        <TabsContent value="invoices" className="mt-6">
          {invoicesPending ? (
            <p className="text-sm text-muted-foreground">
              Run the billing migration in Supabase to enable invoices.
            </p>
          ) : (
            <InvoiceList invoices={invoices} showCompany />
          )}
        </TabsContent>
        <TabsContent value="recurring" className="mt-6">
          <RecurringInvoiceList
            schedules={recurring}
            companies={Object.fromEntries(clients.map((client) => [client.id, client.company_name]))}
          />
        </TabsContent>
        <TabsContent value="history" className="mt-6">
          <PaymentList payments={payments} />
        </TabsContent>
      </HashTabs>
    </div>
  );
}
