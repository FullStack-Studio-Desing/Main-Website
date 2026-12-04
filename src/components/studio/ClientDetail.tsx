import Link from "next/link";
import { CalendarDays, FileText, Mail, Pencil, Phone, Repeat, UserRound, Wallet } from "lucide-react";
import { createReport } from "@/lib/portal/actions";
import { formatDate, formatUsd } from "@/lib/portal/format";
import { isUuid } from "@/lib/portal/validators";
import type {
  ClientRecord,
  InvoiceRecord,
  PaymentMethodRecord,
  PaymentRecord,
  PortalLogin,
  ProjectRecord,
  ReportRecord,
  TicketListItem,
} from "@/lib/portal/types";
import { HashTabs } from "@/components/studio/HashTabs";
import { ContactAccessButton } from "@/components/studio/ContactAccess";
import { accessCandidates, hasLoginFor, personNameFromLabel } from "@/lib/portal/access";
import { ReportForm } from "@/components/studio/ReportForm";
import { BackLink, EmptyState, MiniStat, SectionCard, StatusBadge, ToneIcon, initials } from "@/components/studio/ui";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { TabsContent } from "@/components/ui/tabs";
import { REPORTS_ENABLED } from "@/lib/portal/features";
import type { ReactNode } from "react";
import type { RecurringInvoiceRecord } from "@/server/billing/recurring";
import type { TempPasswordStatus } from "@/server/vault/temp-passwords";
import type { InsightsPanelData } from "@/components/studio/ClientInsightsPanel";
import { ClientPerformance } from "@/components/studio/ClientPerformance";
import {
  ClientBillingSection,
  ClientProjectsSection,
  ClientSetupSection,
  ClientSupportSection,
} from "@/components/studio/ClientSections";

export function ClientDetail({
  client,
  payments,
  projects,
  reports,
  invoices,
  paymentMethods,
  logins,
  tickets = [],
  ticketsPending = false,
  insights = null,
  recurring = null,
  tempPasswords = null,
}: {
  client: ClientRecord;
  payments: PaymentRecord[];
  projects: ProjectRecord[];
  reports: ReportRecord[];
  invoices: InvoiceRecord[];
  paymentMethods: PaymentMethodRecord[];
  logins: PortalLogin[];
  tickets?: TicketListItem[];
  ticketsPending?: boolean;
  /** Performance numbers (Overview) and data sources (Setup); null in previews. */
  insights?: InsightsPanelData | null;
  /** Recurring invoice schedules; null when the table isn't installed. */
  recurring?: RecurringInvoiceRecord[] | null;
  /** Saved temporary app passwords by email; null when saving isn't set up. */
  tempPasswords?: Record<string, TempPasswordStatus> | null;
}) {
  const real = isUuid(client.id);
  const collected = payments
    .filter((payment) => payment.status === "paid")
    .reduce((sum, payment) => sum + payment.amount, 0);
  const openInvoices = invoices.filter(
    (invoice) => invoice.status === "sent" || invoice.status === "failed"
  );
  const contacts = client.contacts ?? [];
  const people = client.people ?? [];
  const candidates = accessCandidates(client, logins);
  // The main contact gets its own row unless a person or contact already shows that email.
  const showMainContact = Boolean(
    client.email &&
      !people.some((person) => person.email?.toLowerCase() === client.email.toLowerCase()) &&
      !contacts.some((contact) => contact.value.toLowerCase() === client.email.toLowerCase()),
  );
  const accessFor = (email: string | null | undefined, name: string | null) =>
    real && email ? (
      <ContactAccessButton
        clientId={client.id}
        email={email}
        name={name}
        hasLogin={hasLoginFor(logins, email)}
        saved={tempPasswords?.[email.trim().toLowerCase()] ?? null}
      />
    ) : null;

  const showInsights = Boolean(insights && real);
  // Fewer, broader tabs. Aliases keep old links (#payments, #access, …) landing on the right section.
  const tabs = [
    { value: "overview", label: "Overview", aliases: ["projects"] },
    {
      value: "billing",
      label: "Billing",
      count: openInvoices.length || undefined,
      aliases: ["invoices", "recurring", "payments", "cards"],
    },
    { value: "support", label: "Support", count: ticketsPending ? undefined : tickets.length },
    ...(REPORTS_ENABLED ? [{ value: "reports", label: "Reports", count: reports.length }] : []),
    { value: "setup", label: "Setup", aliases: ["access", "insights", "sources", "logins", "give-access"] },
  ];

  return (
    <div className="space-y-6">
      <BackLink href="/admin/clients">← Clients</BackLink>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <Avatar className="size-12">
            <AvatarFallback className="font-medium">{initials(client.company_name)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                {client.company_name}
              </h1>
              <StatusBadge status={client.status} />
            </div>
            <p className="mt-1 break-words text-sm text-muted-foreground">
              {[client.contact_name, client.email, client.phone].filter(Boolean).join(" · ")}
            </p>
          </div>
        </div>
        <Button asChild variant="outline">
          <Link href={`/admin/clients/${client.id}/edit`}>
            <Pencil />
            Edit client
          </Link>
        </Button>
      </div>

      <HashTabs tabs={tabs} defaultValue="overview">
        <TabsContent value="overview" className="mt-6 space-y-8">
          {showInsights && insights ? <ClientPerformance clientId={client.id} data={insights} /> : null}

          <section aria-labelledby="account-title" className="space-y-4">
            <h2 id="account-title" className="text-lg font-semibold tracking-tight">
              Account
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <MiniStat
                label="Plan"
                value={client.plan_name}
                hint={client.started_on ? `Since ${formatDate(client.started_on)}` : "Start date not set"}
                icon={<CalendarDays />}
                tone="sky"
              />
              <MiniStat
                label="Monthly"
                value={formatUsd(client.monthly_amount)}
                hint="Per month"
                icon={<Repeat />}
                tone="violet"
              />
              <MiniStat
                label="Collected"
                value={formatUsd(collected)}
                hint="All paid payments"
                icon={<Wallet />}
                tone="emerald"
              />
              <MiniStat
                label="Open invoices"
                value={openInvoices.length}
                hint={formatUsd(openInvoices.reduce((sum, invoice) => sum + invoice.amount, 0))}
                icon={<FileText />}
                tone={openInvoices.length ? "amber" : "slate"}
              />
            </div>
          </section>

          <ClientProjectsSection client={client} projects={projects} real={real} />

          <div className="grid items-start gap-4 lg:grid-cols-3">
            <SectionCard
              className="lg:col-span-2"
              title="Contacts"
              description="Give anyone with an email a login to the app in one tap."
              action={
                real && candidates.some((candidate) => !candidate.hasLogin) ? (
                  <Button asChild variant="ghost" size="sm">
                    <a href="#give-access">Give everyone access</a>
                  </Button>
                ) : undefined
              }
            >
              {contacts.length === 0 && people.length === 0 && !client.email ? (
                <p className="text-sm text-muted-foreground">No contacts yet. Add them from Edit client.</p>
              ) : (
                <ul className="divide-y">
                  {showMainContact ? (
                    <ContactRow
                      icon={<UserRound />}
                      title={client.contact_name || client.email}
                      subtitle="Main contact"
                      detail={[client.contact_name ? client.email : null, client.phone].filter(Boolean).join(" · ")}
                      access={accessFor(client.email, client.contact_name || null)}
                    />
                  ) : null}
                  {people.map((person) => (
                    <ContactRow
                      key={person.id}
                      icon={<UserRound />}
                      title={person.name}
                      subtitle={person.role}
                      detail={[person.email, person.phone].filter(Boolean).join(" · ") || "No email or phone"}
                      access={accessFor(person.email, person.name)}
                    />
                  ))}
                  {contacts.map((contact) => (
                    <ContactRow
                      key={contact.id}
                      icon={contact.kind === "email" ? <Mail /> : <Phone />}
                      title={contact.value}
                      detail={[contact.kind === "email" ? "Email" : "Phone", contact.label].filter(Boolean).join(" · ")}
                      access={contact.kind === "email" ? accessFor(contact.value, personNameFromLabel(contact.label)) : null}
                    />
                  ))}
                </ul>
              )}
            </SectionCard>

            <SectionCard title="Notes" description="Only the studio sees this.">
              {client.billing_notes ? (
                <p className="max-w-[68ch] whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
                  {client.billing_notes}
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">No notes yet.</p>
              )}
            </SectionCard>
          </div>
        </TabsContent>

        <TabsContent value="billing" className="mt-6">
          <ClientBillingSection
            client={client}
            invoices={invoices}
            payments={payments}
            paymentMethods={paymentMethods}
            projects={projects}
            recurring={recurring}
            real={real}
          />
        </TabsContent>

        <TabsContent value="support" className="mt-6">
          <ClientSupportSection clientId={client.id} tickets={tickets} pending={ticketsPending} />
        </TabsContent>

        {REPORTS_ENABLED ? (
        <TabsContent value="reports" className="mt-6 space-y-4">
          <TabSection
            id="reports"
            title="Reports"
            description="Published reports show up in the client portal. Drafts stay here."
          >
            {reports.length === 0 ? (
              <EmptyState icon={<FileText />} title="No reports yet" />
            ) : (
              <Card className="overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Report</TableHead>
                      <TableHead className="hidden sm:table-cell">Period</TableHead>
                      <TableHead className="text-right">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {reports.map((report) => (
                      <TableRow key={report.id}>
                        <TableCell>
                          <Link
                            href={`/admin/reports/${report.id}`}
                            className="font-medium hover:underline"
                          >
                            {report.title}
                          </Link>
                          <span className="block text-xs text-muted-foreground sm:hidden">
                            {report.period_label}
                          </span>
                        </TableCell>
                        <TableCell className="hidden text-muted-foreground sm:table-cell">
                          {report.period_label}
                        </TableCell>
                        <TableCell className="text-right">
                          <StatusBadge status={report.status} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>
            )}
          </TabSection>
          <SectionCard title="New report" description="File a report for this client.">
            <ReportForm action={createReport.bind(null, client.id)} submitLabel="File report" />
          </SectionCard>
        </TabsContent>
        ) : null}

        <TabsContent value="setup" className="mt-6">
          <ClientSetupSection client={client} logins={logins} insights={insights} tempPasswords={tempPasswords} real={real} />
        </TabsContent>
      </HashTabs>
    </div>
  );
}

/** One person or contact line, with their app access on the right. */
function ContactRow({
  icon,
  title,
  subtitle,
  detail,
  access,
}: {
  icon: ReactNode;
  title: string;
  subtitle?: string;
  detail?: string;
  access?: ReactNode;
}) {
  return (
    <li className="flex flex-wrap items-center gap-3 py-3 text-sm first:pt-0 last:pb-0">
      <ToneIcon icon={icon} tone="slate" size="sm" />
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">
          {title}
          {subtitle ? <span className="ml-2 font-normal text-muted-foreground">{subtitle}</span> : null}
        </p>
        {detail ? <p className="break-words text-muted-foreground">{detail}</p> : null}
      </div>
      {access ? <div className="ml-auto shrink-0">{access}</div> : null}
    </li>
  );
}

/** Heading row for a tab whose body is already a card or table. */
function TabSection({
  id,
  title,
  description,
  action,
  children,
}: {
  id: string;
  title: string;
  description: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-8 space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
