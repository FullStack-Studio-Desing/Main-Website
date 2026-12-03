import type { Metadata } from "next";
import { CircleCheck, CreditCard, Undo2 } from "lucide-react";
import { Blocked, PreviewNote, QueryError } from "@/components/studio/Blocked";
import { FormDialog } from "@/components/studio/FormDialog";
import { HashTabs } from "@/components/studio/HashTabs";
import { PaymentMethodForm } from "@/components/studio/PaymentMethodForm";
import { PaymentMethodList } from "@/components/studio/PaymentMethodList";
import { PortalInvoiceTable } from "@/components/studio/portal/PortalInvoiceTable";
import { PortalPaymentList } from "@/components/studio/portal/PortalPaymentList";
import { HeroCard, MiniStat, PageIntro, SectionCard, heroStatus } from "@/components/studio/ui";
import { TabsContent } from "@/components/ui/tabs";
import { formatDate, formatUsd, todayISO } from "@/lib/portal/format";
import { loadInvoiceTokens } from "@/lib/portal/invoice-queries";
import { getPortalHome } from "@/lib/portal/queries";
import { samplePortal, showPreview } from "@/lib/portal/sample";
import { requireClient } from "@/lib/portal/session";
import type {
  ClientRecord,
  InvoiceRecord,
  PaymentMethodRecord,
  PaymentRecord,
} from "@/lib/portal/types";

export const metadata: Metadata = {
  title: "Payments · FullStack Studio",
};

type BillingData = {
  client: ClientRecord;
  invoices: InvoiceRecord[];
  payments: PaymentRecord[];
  methods: PaymentMethodRecord[];
  payPaths: Record<string, string | null>;
  projectNames?: Record<string, string>;
};

export default async function PortalPaymentsPage() {
  const session = await requireClient();

  if (session.kind !== "ready") {
    if (session.kind === "unconfigured" && showPreview()) {
      const data = samplePortal();
      return (
        <>
          <Blocked session={session} />
          <PreviewNote />
          <div className="mt-12">
            <Billing
              client={data.client}
              invoices={data.invoices}
              payments={data.payments}
              methods={data.paymentMethods}
              payPaths={await buildPayPaths(data.invoices.map((invoice) => invoice.id))}
            />
          </div>
        </>
      );
    }
    return <Blocked session={session} />;
  }

  if (!session.profile.client_id) {
    return <PageIntro title="Payments" lede="Your login is not linked to a company yet." />;
  }

  const result = await getPortalHome(session.profile.client_id);
  if (!result.ok) return <QueryError reason={result.reason} />;
  if (!result.data) {
    return <PageIntro title="Payments" lede="We could not find your company record." />;
  }

  const { client, invoices, payments, paymentMethods, projects } = result.data;
  return (
    <Billing
      client={client}
      invoices={invoices}
      payments={payments}
      methods={paymentMethods}
      payPaths={await buildPayPaths(invoices.map((invoice) => invoice.id))}
      projectNames={Object.fromEntries(projects.map((project) => [project.id, project.name]))}
    />
  );
}

async function buildPayPaths(ids: string[]) {
  const tokens = await loadInvoiceTokens(ids);
  const payPaths: Record<string, string | null> = {};
  for (const id of ids) {
    payPaths[id] = tokens[id] ? `/pay/${tokens[id]}` : null;
  }
  return payPaths;
}

function Billing({ client, invoices, payments, methods, payPaths, projectNames }: BillingData) {
  const today = todayISO();
  const year = today.slice(0, 4);
  const inYear = (value: string | null | undefined) => Boolean(value && value.slice(0, 4) === year);

  const unpaid = invoices.filter((invoice) => invoice.status === "sent" || invoice.status === "failed");
  const amountDue = unpaid.reduce((sum, invoice) => sum + invoice.amount, 0);
  const pastDue = unpaid.filter((invoice) => invoice.due_on && invoice.due_on < today).length;
  // Oldest due date first; undated invoices last.
  const nextDue = [...unpaid].sort((a, b) => (a.due_on ?? "9999").localeCompare(b.due_on ?? "9999"))[0];

  const paidRows = payments.filter(
    (payment) =>
      (payment.status === "paid" || payment.status === "partially_refunded") &&
      inYear(payment.paid_on ?? payment.created_at),
  );
  const paidThisYear = paidRows.reduce(
    (sum, payment) => sum + payment.amount - (payment.refunded_amount ?? 0),
    0,
  );

  const refundedRows = payments.filter(
    (payment) => (payment.refunded_amount ?? 0) > 0 || payment.status === "refunded",
  );
  const refundedTotal = refundedRows.reduce(
    (sum, payment) =>
      sum + (payment.refunded_amount || (payment.status === "refunded" ? payment.amount : 0)),
    0,
  );

  const plural = (count: number, noun: string) => `${count} ${noun}${count === 1 ? "" : "s"}`;
  const invoiceNumbers = Object.fromEntries(invoices.map((invoice) => [invoice.id, invoice.number]));

  const tabs = [
    { value: "invoices", label: "Invoices", count: unpaid.length || undefined },
    { value: "history", label: "History", count: payments.length || undefined },
    { value: "cards", label: "Cards", count: methods.length || undefined },
  ];

  return (
    <div className="space-y-6">
      <PageIntro
        title="Payments"
        lede="Invoices, payment history, and saved cards in one place. Amounts in USD."
      />

      <div className="grid gap-3 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-4">
        <HeroCard
          eyebrow="Amount due"
          status={
            unpaid.length === 0
              ? "All caught up"
              : pastDue
                ? `${pastDue} past due`
                : nextDue?.due_on
                  ? `Due ${formatDate(nextDue.due_on)}`
                  : plural(unpaid.length, "unpaid invoice")
          }
          statusColor={unpaid.length === 0 ? heroStatus.good : pastDue ? heroStatus.bad : heroStatus.warn}
          value={formatUsd(amountDue)}
          caption={
            unpaid.length
              ? `${plural(unpaid.length, "unpaid invoice")} · amounts in USD`
              : "Nothing to pay right now. Thank you!"
          }
          action={
            nextDue && payPaths[nextDue.id]
              ? { label: `Pay ${nextDue.number}`, href: payPaths[nextDue.id]!, icon: <CreditCard /> }
              : undefined
          }
        />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-1 lg:gap-4">
          <MiniStat
            label="Paid this year"
            value={formatUsd(paidThisYear)}
            hint={plural(paidRows.length, "payment")}
            icon={<CircleCheck />}
            tone="emerald"
          />
          <MiniStat
            label="Refunded"
            value={formatUsd(refundedTotal)}
            hint={plural(refundedRows.length, "payment")}
            icon={<Undo2 />}
            tone="violet"
          />
        </div>
      </div>

      <HashTabs tabs={tabs} defaultValue="invoices">
        <TabsContent value="invoices" className="mt-6">
          <PortalInvoiceTable invoices={invoices} payPaths={payPaths} projectNames={projectNames} />
        </TabsContent>

        <TabsContent value="history" className="mt-6">
          <PortalPaymentList payments={payments} invoiceNumbers={invoiceNumbers} />
        </TabsContent>

        <TabsContent value="cards" className="mt-6">
          <SectionCard
            title="Saved cards"
            description="Stored by Mercado Pago. The default card is charged when you approve a charge, and you still enter the security code when paying."
            action={
              <FormDialog
                hash="add-card"
                trigger="Add a card"
                title="Add a card"
                description="Tokenize a card with Mercado Pago. It will be available for future charges."
              >
                <PaymentMethodForm
                  defaultTaxIdType={client.tax_id_type}
                  defaultTaxIdNumber={client.tax_id_number}
                />
              </FormDialog>
            }
          >
            <PaymentMethodList clientId={client.id} methods={methods} />
          </SectionCard>
        </TabsContent>
      </HashTabs>
    </div>
  );
}
