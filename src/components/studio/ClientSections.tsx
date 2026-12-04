// Sections of the admin client page (src/components/studio/ClientDetail.tsx), in the app-style list look.
import Link from "next/link";
import type { ReactNode } from "react";
import {
  ChevronRight,
  CircleCheck,
  CreditCard,
  FileText,
  FolderKanban,
  KeyRound,
  LifeBuoy,
  MessageSquareReply,
  Pencil,
  Receipt,
  UserRound,
  Wallet,
} from "lucide-react";
import { createPayment, createProject, deletePayment, deletePortalLogin, savePortalLogin } from "@/lib/portal/actions";
import { createInvoice, removePaymentMethod } from "@/lib/portal/billing-actions";
import { formatDate, formatUsd, todayISO } from "@/lib/portal/format";
import type {
  ClientRecord,
  InvoiceRecord,
  PaymentMethodRecord,
  PaymentRecord,
  PortalLogin,
  ProjectRecord,
  TicketListItem,
} from "@/lib/portal/types";
import { AccessForm } from "@/components/studio/AccessForm";
import { compact } from "@/components/studio/InsightsCards";
import type { InsightsSnapshot } from "@/server/insights/sync";
import { ConfirmForm } from "@/components/studio/ConfirmForm";
import { BulkAccessForm, LoginTools } from "@/components/studio/ContactAccess";
import type { TempPasswordStatus } from "@/server/vault/temp-passwords";
import { accessCandidates } from "@/lib/portal/access";
import { FormDialog } from "@/components/studio/FormDialog";
import { InvoiceActions, loadPayPaths } from "@/components/studio/InvoiceList";
import { InvoiceForm } from "@/components/studio/InvoiceForm";
import { PaymentForm } from "@/components/studio/PaymentForm";
import { PaymentStatusSelect } from "@/components/studio/PaymentStatusSelect";
import { ProjectForm } from "@/components/studio/ProjectForm";
import { RecurringInvoiceList } from "@/components/studio/RecurringInvoiceList";
import type { RecurringInvoiceRecord } from "@/server/billing/recurring";
import { plural } from "@/components/studio/home";
import { relativeTime } from "@/components/studio/project/labels";
import { statusTone, type Tone } from "@/components/studio/portal/tones";
import { EmptyState, MiniStat, StatusBadge, ToneIcon, isOverdue } from "@/components/studio/ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// ---------------------------------------------------------------- Shared pieces

/** Section title row: heading + one line of context on the left, actions on the right. */
export function SectionHead({ id, title, detail, action }: { id?: string; title: string; detail?: ReactNode; action?: ReactNode }) {
  return (
    <div id={id} className="flex scroll-mt-8 flex-wrap items-end justify-between gap-3">
      <div className="min-w-0 space-y-1">
        <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
        {detail ? <p className="text-sm text-muted-foreground">{detail}</p> : null}
      </div>
      {action ? <div className="flex items-center gap-2">{action}</div> : null}
    </div>
  );
}

/** Rounded list card; rows are separated by hairlines. */
function Rows({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      className={cn(
        "divide-y overflow-hidden rounded-[20px] border bg-card text-card-foreground shadow-sm dark:shadow-none",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** One list row. Links get a hover and a chevron; `side` sits before the chevron. */
function Row({
  href,
  leading,
  title,
  detail,
  side,
  actions,
}: {
  href?: string;
  leading?: ReactNode;
  title: ReactNode;
  detail?: ReactNode;
  side?: ReactNode;
  /** Buttons or forms; kept outside the link so they don't navigate. */
  actions?: ReactNode;
}) {
  const main = (
    <>
      {leading}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold">{title}</span>
        {detail ? <span className="block truncate text-xs text-muted-foreground">{detail}</span> : null}
      </span>
      {side ? <span className="flex shrink-0 flex-col items-end gap-1 text-right">{side}</span> : null}
      {href ? <ChevronRight className="size-4 shrink-0 text-muted-foreground" /> : null}
    </>
  );
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
      {href ? (
        <Link href={href} className="flex min-w-0 flex-1 items-center gap-3 px-5 py-3.5 transition-colors hover:bg-muted/60">
          {main}
        </Link>
      ) : (
        <div className="flex min-w-0 flex-1 items-center gap-3 px-5 py-3.5">{main}</div>
      )}
      {actions ? (
        <div className="flex flex-wrap items-center gap-1.5 px-5 pb-3.5 sm:pb-0 sm:pl-0 sm:pr-4">{actions}</div>
      ) : null}
    </div>
  );
}

const toneOf = (status: string): Tone => statusTone[status] ?? "slate";

// ---------------------------------------------------------------- Overview: projects

/** "1.3k clicks · 3.9k visitors · 46 leads" from a project's latest numbers, or null. */
function insightsLine(data: InsightsSnapshot | undefined) {
  if (!data) return null;
  const parts = [
    data.search ? `${compact(data.search.clicks)} clicks` : null,
    data.traffic ? `${compact(data.traffic.users)} visitors` : null,
    data.ads ? `${data.ads.leads} leads` : null,
  ].filter(Boolean);
  return parts.length ? `${parts.join(" · ")} · last 28 days` : null;
}

export function ClientProjectsSection({
  client,
  projects,
  insights = {},
  real,
}: {
  client: ClientRecord;
  projects: ProjectRecord[];
  /** Latest numbers by project id. */
  insights?: Record<string, InsightsSnapshot>;
  real: boolean;
}) {
  const today = todayISO();
  const order = ["active", "planning", "paused", "completed", "cancelled"];
  const sorted = [...projects].sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status));
  const live = projects.filter((project) => project.status === "active" || project.status === "planning").length;
  return (
    <section className="space-y-4">
      <SectionHead
        id="projects"
        title="Projects"
        detail={projects.length ? `${live} in progress · ${plural(projects.length, "project")} in total` : "Deliverables and retainers for this client."}
        action={
          real ? (
            <FormDialog
              key={projects.length}
              trigger="Add project"
              title="Add project"
              description={`New project for ${client.company_name}.`}
              variant="outline"
              size="sm"
            >
              <ProjectForm action={createProject.bind(null, client.id)} showSeparator={false} />
            </FormDialog>
          ) : null
        }
      />
      {projects.length === 0 ? (
        <EmptyState icon={<FolderKanban />} title="No projects yet" description="Add one to track its tasks and updates." />
      ) : (
        <Rows>
          {sorted.map((project) => {
            const overdue = isOverdue(project, today);
            return (
              <Row
                key={project.id}
                href={`/admin/projects/${project.id}`}
                leading={<ToneIcon icon={<FolderKanban />} tone={overdue ? "rose" : toneOf(project.status)} />}
                title={project.name}
                detail={
                  insightsLine(insights[project.id]) ??
                  (project.description || (project.started_on ? `Started ${formatDate(project.started_on)}` : "No description"))
                }
                side={
                  <>
                    <StatusBadge status={project.status} />
                    <span className={cn("text-xs tabular-nums", overdue ? "font-semibold text-destructive" : "text-muted-foreground")}>
                      {project.due_on ? `${overdue ? "Overdue · " : "Due "}${formatDate(project.due_on)}` : "No due date"}
                      {project.budget !== null ? ` · ${formatUsd(project.budget)}` : ""}
                    </span>
                  </>
                }
              />
            );
          })}
        </Rows>
      )}
    </section>
  );
}

// ---------------------------------------------------------------- Billing

const isOpenInvoice = (invoice: InvoiceRecord) => invoice.status === "sent" || invoice.status === "failed";

export async function ClientBillingSection({
  client,
  invoices,
  payments,
  paymentMethods,
  projects,
  recurring,
  real,
}: {
  client: ClientRecord;
  invoices: InvoiceRecord[];
  payments: PaymentRecord[];
  paymentMethods: PaymentMethodRecord[];
  projects: ProjectRecord[];
  /** Null when the recurring_invoices table isn't installed yet. */
  recurring: RecurringInvoiceRecord[] | null;
  real: boolean;
}) {
  const open = invoices.filter(isOpenInvoice);
  const outstanding = open.reduce((sum, invoice) => sum + invoice.amount, 0);
  const collected = payments.filter((payment) => payment.status === "paid").reduce((sum, payment) => sum + payment.amount, 0);
  const lastPaid = payments.filter((payment) => payment.status === "paid" && payment.paid_on).sort((a, b) => (b.paid_on ?? "").localeCompare(a.paid_on ?? ""))[0];
  const card = paymentMethods.find((method) => method.is_default) ?? paymentMethods[0];
  const payPathFor = await loadPayPaths(invoices);
  // Open invoices first, then newest.
  const sortedInvoices = [...invoices].sort(
    (a, b) => Number(isOpenInvoice(b)) - Number(isOpenInvoice(a)) || b.created_at.localeCompare(a.created_at),
  );

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <MiniStat
          label="Outstanding"
          value={formatUsd(outstanding)}
          hint={open.length ? `${plural(open.length, "open invoice")}` : "Nothing due"}
          icon={<Receipt />}
          tone={open.length ? "amber" : "emerald"}
        />
        <MiniStat
          label="Collected"
          value={formatUsd(collected)}
          hint={lastPaid?.paid_on ? `Last paid ${formatDate(lastPaid.paid_on)}` : "No payments yet"}
          icon={<Wallet />}
          tone="emerald"
        />
        <MiniStat
          label="Card on file"
          value={card ? `${(card.brand ?? "Card").toUpperCase()} ···· ${card.last_four ?? "????"}` : "None"}
          hint={card ? (paymentMethods.length > 1 ? `${paymentMethods.length} cards saved` : "Charged from invoices") : "Client adds one in their portal"}
          icon={<CreditCard />}
          tone={card ? "sky" : "slate"}
        />
      </div>

      <section className="space-y-4">
        <SectionHead
          id="invoices"
          title="Invoices"
          detail="Charge the card on file or share the pay link."
          action={
            real ? (
              <FormDialog trigger="New invoice" title="New invoice" description={`Invoice ${client.company_name}.`} size="sm">
                <InvoiceForm
                  action={createInvoice.bind(null, client.id)}
                  paymentMethods={paymentMethods}
                  projects={projects}
                  defaultAmount={client.monthly_amount}
                  defaultTitle={`${client.plan_name} retainer`}
                />
              </FormDialog>
            ) : null
          }
        />
        {invoices.length === 0 ? (
          <EmptyState icon={<FileText />} title="No invoices yet" description="Send one and it shows up in the client's app to pay." />
        ) : (
          <Rows>
            {sortedInvoices.map((invoice) => (
              <Row
                key={invoice.id}
                href={`/admin/invoices/${invoice.id}`}
                leading={<ToneIcon icon={<FileText />} tone={toneOf(invoice.status)} />}
                title={invoice.title}
                detail={[
                  invoice.number,
                  invoice.period_label,
                  invoice.billing_type === "recurring" ? "Recurring" : "One-time",
                  invoice.due_on ? `due ${formatDate(invoice.due_on)}` : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
                side={
                  <>
                    <span className="text-sm font-semibold tabular-nums">{formatUsd(invoice.amount)}</span>
                    <StatusBadge status={invoice.status} />
                  </>
                }
                actions={
                  real && invoice.status !== "paid" && invoice.status !== "void" ? (
                    <InvoiceActions clientId={client.id} invoice={invoice} payPath={payPathFor(invoice)} />
                  ) : undefined
                }
              />
            ))}
          </Rows>
        )}
      </section>

      {real ? (
        <section className="space-y-4">
          <SectionHead
            id="recurring"
            title="Recurring"
            detail={
              recurring?.some((schedule) => schedule.active)
                ? `${plural(recurring.filter((schedule) => schedule.active).length, "active schedule")} · new invoices go out on their own.`
                : "Invoices that go out on their own every week or month."
            }
          />
          <RecurringInvoiceList schedules={recurring} emptyHint="Create an invoice and turn on “Make it recurring” to bill this client automatically." />
        </section>
      ) : null}

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <section className="space-y-4">
          <SectionHead
            id="payments"
            title="Payments"
            detail="Mercado Pago charges and payments you record by hand."
            action={
              <FormDialog
                key={payments.length}
                trigger="Record payment"
                title="Record payment"
                description={`Manual payment for ${client.company_name}.`}
                variant="outline"
                size="sm"
              >
                <PaymentForm action={createPayment.bind(null, client.id)} />
              </FormDialog>
            }
          />
          {payments.length === 0 ? (
            <EmptyState icon={<Wallet />} title="No payments yet" />
          ) : (
            <Rows>
              {payments.map((payment) => (
                <Row
                  key={payment.id}
                  leading={<ToneIcon icon={<Wallet />} tone={toneOf(payment.status)} />}
                  title={
                    <>
                      {formatUsd(payment.amount)}
                      <span className="ml-2 font-normal text-muted-foreground">
                        {payment.paid_on ? formatDate(payment.paid_on) : "No date"}
                        {payment.period_label ? ` · ${payment.period_label}` : ""}
                      </span>
                    </>
                  }
                  detail={[payment.method, payment.reference, payment.notes].filter(Boolean).join(" · ") || "No method or reference"}
                  actions={
                    real ? (
                      <>
                        <PaymentStatusSelect clientId={client.id} paymentId={payment.id} status={payment.status} />
                        <ConfirmForm
                          action={deletePayment.bind(null, client.id, payment.id)}
                          message={`Delete this ${formatUsd(payment.amount)} payment?`}
                          label="Delete"
                        />
                      </>
                    ) : (
                      <StatusBadge status={payment.status} />
                    )
                  }
                />
              ))}
            </Rows>
          )}
        </section>

        <section className="space-y-4">
          <SectionHead id="cards" title="Cards on file" detail="Clients add cards in their portal." />
          {paymentMethods.length === 0 ? (
            <EmptyState icon={<CreditCard />} title="No card on file yet" />
          ) : (
            <Rows>
              {paymentMethods.map((method) => (
                <Row
                  key={method.id}
                  leading={<ToneIcon icon={<CreditCard />} tone="sky" />}
                  title={
                    <span className="flex items-center gap-2">
                      {(method.brand ?? "Card").toUpperCase()} ···· {method.last_four ?? "????"}
                      {method.is_default ? <Badge variant="secondary">Default</Badge> : null}
                    </span>
                  }
                  detail={[
                    method.holder_name ?? "Card on file",
                    method.exp_month && method.exp_year ? `Exp ${String(method.exp_month).padStart(2, "0")}/${method.exp_year}` : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                  actions={
                    real ? (
                      <ConfirmForm
                        action={async (formData) => {
                          "use server";
                          await removePaymentMethod(client.id, method.id, formData);
                        }}
                        message="Remove this card from Mercado Pago and the portal?"
                        label="Remove"
                      />
                    ) : undefined
                  }
                />
              ))}
            </Rows>
          )}
        </section>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Support

const ticketGroups: { label: string; statuses: string[] }[] = [
  { label: "Needs the studio", statuses: ["open", "awaiting_studio", "blocked"] },
  { label: "In progress", statuses: ["in_progress", "awaiting_client"] },
  { label: "Done", statuses: ["resolved", "closed"] },
];

export function ClientSupportSection({ clientId, tickets, pending }: { clientId: string; tickets: TicketListItem[]; pending: boolean }) {
  if (pending) {
    return <p className="text-sm text-muted-foreground">Run the support tickets migration in Supabase to enable tickets.</p>;
  }
  const count = (statuses: string[]) => tickets.filter((ticket) => statuses.includes(ticket.status)).length;
  const sorted = [...tickets].sort((a, b) => b.last_message_at.localeCompare(a.last_message_at));
  const now = Date.now();

  return (
    <div className="space-y-6">
      <SectionHead
        title="Support"
        detail="Conversations this client opened with the studio."
        action={
          <Button asChild variant="outline" size="sm">
            <Link href={`/admin/tickets?client=${clientId}`}>Open in inbox</Link>
          </Button>
        }
      />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <MiniStat label="Needs the studio" value={count(ticketGroups[0].statuses)} icon={<MessageSquareReply />} tone={count(ticketGroups[0].statuses) ? "violet" : "slate"} />
        <MiniStat label="In progress" value={count(ticketGroups[1].statuses)} icon={<LifeBuoy />} tone="sky" />
        <MiniStat label="Done" value={count(ticketGroups[2].statuses)} icon={<CircleCheck />} tone="emerald" />
      </div>
      {tickets.length === 0 ? (
        <EmptyState icon={<LifeBuoy />} title="No tickets yet" description="When this client asks for help in their app, it shows up here." />
      ) : (
        ticketGroups.map((group) => {
          const rows = sorted.filter((ticket) => group.statuses.includes(ticket.status));
          if (!rows.length) return null;
          return (
            <section key={group.label} className="space-y-2.5">
              <div className="flex items-center justify-between gap-3 px-1">
                <p className="text-sm font-semibold">{group.label}</p>
                <p className="text-xs tabular-nums text-muted-foreground">{rows.length}</p>
              </div>
              <Rows>
                {rows.map((ticket) => (
                  <Row
                    key={ticket.id}
                    href={`/admin/tickets/${ticket.number}`}
                    leading={<ToneIcon icon={<LifeBuoy />} tone={toneOf(ticket.status)} />}
                    title={ticket.title}
                    detail={`${ticket.number} · ${ticket.project_name ?? "General"} · ${relativeTime(ticket.last_message_at, now)}`}
                    side={<StatusBadge status={ticket.status} />}
                  />
                ))}
              </Rows>
            </section>
          );
        })
      )}
    </div>
  );
}

// ---------------------------------------------------------------- Setup

export function ClientSetupSection({
  client,
  logins,
  tempPasswords = null,
  contacts,
  real,
}: {
  client: ClientRecord;
  logins: PortalLogin[];
  tempPasswords?: Record<string, TempPasswordStatus> | null;
  /** The client's contacts card, with each person's app access. */
  contacts?: ReactNode;
  real: boolean;
}) {
  const candidates = accessCandidates(client, logins);
  return (
    <div className="space-y-10">
      {contacts ? <div id="contacts" className="scroll-mt-8">{contacts}</div> : null}

      {/* Full width: each login row carries its password and send tools. */}
      <section className="space-y-4">
          <SectionHead
            id="logins"
            title="App access"
            detail="People who can sign in to this company's app."
            action={
              real ? (
                <>
                {/* Always mounted: the passwords it shows must survive the refresh after saving. */}
                {candidates.length ? (
                  <FormDialog
                    trigger={candidates.some((candidate) => !candidate.hasLogin) ? "Give everyone access" : "New passwords"}
                    title="Logins and passwords"
                    description={`Create app logins for the people at ${client.company_name}, or give existing ones a new temporary password.`}
                    hash="give-access"
                    size="sm"
                  >
                    <BulkAccessForm clientId={client.id} candidates={candidates} />
                  </FormDialog>
                ) : null}
                <FormDialog
                  trigger="Add login"
                  title="Add login"
                  description={`Someone at ${client.company_name} who can sign in.`}
                  variant="outline"
                  size="sm"
                >
                  <AccessForm
                    clientId={client.id}
                    action={savePortalLogin.bind(null, client.id)}
                    login={null}
                    defaultEmail={logins.length === 0 ? client.email : undefined}
                    defaultName={logins.length === 0 ? client.contact_name : undefined}
                  />
                </FormDialog>
                </>
              ) : null
            }
          />
          {logins.length === 0 ? (
            <EmptyState icon={<KeyRound />} title="No logins yet" description="Add one so people at this company can open their app." />
          ) : (
            <Rows>
              {logins.map((login) => (
                <Row
                  key={login.id}
                  leading={<ToneIcon icon={<UserRound />} tone="slate" />}
                  title={login.full_name || login.email}
                  detail={login.full_name ? login.email : "No name set"}
                  actions={
                    real ? (
                      <>
                        <LoginTools clientId={client.id} email={login.email} saved={tempPasswords?.[login.email.toLowerCase()] ?? null} />
                        <FormDialog
                          trigger="Set password"
                          title="Set password"
                          description={`Set a new password for ${login.email}.`}
                          variant="ghost"
                          size="sm"
                          showIcon={false}
                        >
                          <AccessForm clientId={client.id} action={savePortalLogin.bind(null, client.id)} login={login} />
                        </FormDialog>
                        <ConfirmForm
                          label="Remove"
                          message={`Remove app access for ${login.email}? They will not be able to sign in.`}
                          action={deletePortalLogin.bind(null, client.id, login.id)}
                        />
                      </>
                    ) : undefined
                  }
                />
              ))}
            </Rows>
          )}
      </section>

      <div className="max-w-3xl">
        <section className="space-y-4">
          <SectionHead
            title="Client details"
            detail="Company, plan, contacts, and notes."
            action={
              <Button asChild variant="outline" size="sm">
                <Link href={`/admin/clients/${client.id}/edit`}>
                  <Pencil />
                  Edit
                </Link>
              </Button>
            }
          />
          <Rows>
            <DetailRow label="Company" value={client.company_name} />
            <DetailRow label="Main contact" value={[client.contact_name, client.email, client.phone].filter(Boolean).join(" · ") || "—"} />
            <DetailRow label="Plan" value={`${client.plan_name} · ${formatUsd(client.monthly_amount)} per month`} />
            <DetailRow label="Started" value={client.started_on ? formatDate(client.started_on) : "Not set"} />
            <DetailRow label="Status" value={<StatusBadge status={client.status} />} />
          </Rows>
        </section>
      </div>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 px-5 py-3 text-sm">
      <span className="shrink-0 text-muted-foreground">{label}</span>
      <span className="min-w-0 truncate text-right font-medium">{value}</span>
    </div>
  );
}
