import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, CreditCard, KeyRound, Mail, Pencil, Phone, Receipt, Star, UserRound } from "lucide-react";
import { roleChip, toneChip, type Tone } from "@/components/studio/portal/tones";
import { cn } from "@/lib/utils";
import { Blocked, PreviewNote, QueryError } from "@/components/studio/Blocked";
import { Alert, EmptyState, PageIntro, SectionCard, StatusBadge, initials } from "@/components/studio/ui";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatDate, formatUsd } from "@/lib/portal/format";
import { listCompanyLogins } from "@/lib/portal/company-queries";
import { getClientBundle } from "@/lib/portal/queries";
import { sampleBundle, showPreview } from "@/lib/portal/sample";
import { requireClient } from "@/lib/portal/session";
import type { ClientContact, ClientPerson, ClientRecord, PortalLogin } from "@/lib/portal/types";

type Props = { searchParams?: Promise<{ saved?: string }> };

export const metadata: Metadata = {
  title: "Company · FullStack Studio",
};

export default async function PortalCompanyPage({ searchParams }: Props) {
  const session = await requireClient();
  const params = searchParams ? await searchParams : {};

  if (session.kind !== "ready") {
    if (session.kind === "unconfigured" && showPreview()) {
      const bundle = sampleBundle("sample-northwind");
      if (!bundle) return <Blocked session={session} />;
      return (
        <>
          <Blocked session={session} />
          <PreviewNote />
          <div className="mt-12">
            <CompanyProfile client={bundle.client} />
          </div>
        </>
      );
    }
    return <Blocked session={session} />;
  }

  if (!session.profile.client_id) {
    return <PageIntro title="Company" lede="Your login is not linked to a company yet." />;
  }

  const [result, logins] = await Promise.all([
    getClientBundle(session.profile.client_id),
    listCompanyLogins(session.profile.client_id),
  ]);
  if (!result.ok) return <QueryError reason={result.reason} />;
  if (!result.data) {
    return <PageIntro title="Company" lede="We could not find your company record." />;
  }

  return (
    <CompanyProfile
      client={result.data.client}
      logins={logins}
      currentEmail={session.email}
      saved={params.saved === "1"}
      editable
    />
  );
}

function CompanyProfile({
  client,
  logins = null,
  currentEmail,
  saved = false,
  editable = false,
}: {
  client: ClientRecord;
  logins?: PortalLogin[] | null;
  currentEmail?: string;
  saved?: boolean;
  editable?: boolean;
}) {
  const contacts = client.contacts ?? [];
  const people = client.people ?? [];

  return (
    <div className="space-y-6">
      {saved ? <Alert tone="notice">Contacts saved. The studio sees the update right away.</Alert> : null}

      <Card className="overflow-hidden">
        <div className="h-20 bg-gradient-to-r from-emerald-500/25 via-sky-500/20 to-violet-500/25" />
        <CardContent className="-mt-10 space-y-3 p-6 pt-0">
          <div className="flex items-end justify-between gap-4">
            <span className="flex size-20 shrink-0 items-center justify-center rounded-2xl border-4 border-background bg-gradient-to-br from-emerald-500 to-sky-600 text-2xl font-semibold text-white shadow-sm">
              {initials(client.company_name)}
            </span>
            {editable ? (
              <Button asChild>
                <Link href="/portal/company/edit">
                  <Pencil />
                  <span className="hidden sm:inline">Edit people &amp; contacts</span>
                  <span className="sm:hidden">Edit</span>
                </Link>
              </Button>
            ) : null}
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-semibold tracking-tight text-foreground">
              {client.company_name}
            </h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <StatusBadge status={client.status} />
              <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-300">
                {client.plan_name} plan
              </span>
              {client.started_on ? <span>Client since {formatDate(client.started_on)}</span> : null}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <DetailTile icon={<UserRound />} tone="violet" label="Primary contact" value={client.contact_name || "Not set"} />
        <DetailTile
          icon={<Mail />}
          tone="sky"
          label="Billing email"
          value={client.email}
          href={`mailto:${client.email}`}
        />
        <DetailTile
          icon={<Phone />}
          tone="emerald"
          label="Phone"
          value={client.phone || "Not set"}
          href={client.phone ? `tel:${client.phone.replace(/\s+/g, "")}` : undefined}
        />
        <DetailTile
          icon={<CreditCard />}
          tone="amber"
          label="Plan"
          value={`${client.plan_name} · ${formatUsd(client.monthly_amount)}/mo`}
        />
        <DetailTile
          icon={<CalendarDays />}
          tone="slate"
          label="Client since"
          value={client.started_on ? formatDate(client.started_on) : "Not set"}
        />
        <DetailTile
          icon={<Receipt />}
          tone="rose"
          label="Tax ID"
          value={maskTaxId(client.tax_id_type, client.tax_id_number)}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <SectionCard
          className="lg:col-span-3"
          title="People"
          description="Who we work with day to day."
          action={
            editable ? (
              <Button asChild variant="ghost" size="sm">
                <Link href="/portal/company/edit">Edit</Link>
              </Button>
            ) : undefined
          }
        >
          {people.length === 0 ? (
            <EmptyState icon={<UserRound />} title="No people listed" />
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2">
              {people.map((person, index) => (
                <PersonCard key={person.id} person={person} primary={index === 0} />
              ))}
            </ul>
          )}
        </SectionCard>

        <div className="space-y-6 lg:col-span-2">
          <SectionCard title="Contact methods" description="Extra emails and phones we can reach.">
            {contacts.length === 0 ? (
              <p className="text-sm text-muted-foreground">No extra contacts on file.</p>
            ) : (
              <ul className="space-y-2">
                {contacts.map((contact) => (
                  <ContactRow key={contact.id} contact={contact} />
                ))}
              </ul>
            )}
          </SectionCard>

          {logins ? (
            <SectionCard title="Portal team" description="Everyone with a login. Ask the studio to add or remove someone.">
              {logins.length === 0 ? (
                <EmptyState icon={<KeyRound />} title="No logins yet" />
              ) : (
                <ul className="space-y-2">
                  {logins.map((login) => (
                    <li key={login.id} className="flex items-center gap-3">
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-muted-foreground">
                        {initials(login.full_name || login.email)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-foreground">
                          {login.full_name || login.email}
                          {login.email === currentEmail ? (
                            <span className="ml-2 rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-300">
                              You
                            </span>
                          ) : null}
                        </p>
                        {login.full_name ? (
                          <p className="truncate text-xs text-muted-foreground">{login.email}</p>
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>
          ) : null}
        </div>
      </div>

      <Card className="border-dashed">
        <CardContent className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-foreground">Company name, plan, billing email, or tax ID?</p>
            <p className="mt-1 text-sm text-muted-foreground">
              These go through the studio. Send a request and we will update them for you.
            </p>
          </div>
          <Button asChild variant="outline">
            <Link href="/portal/tickets/new?category=account">Request a change</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

function DetailTile({
  icon,
  tone,
  label,
  value,
  href,
}: {
  icon: React.ReactNode;
  tone: Tone;
  label: string;
  value: string;
  href?: string;
}) {
  const content = (
    <>
      <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl [&>svg]:size-5", toneChip[tone])}>
        {icon}
      </span>
      <span className="min-w-0">
        <span className="block text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</span>
        <span className="block truncate text-sm font-medium text-foreground">{value}</span>
      </span>
    </>
  );
  return (
    <Card className={cn(href && "transition-colors hover:bg-muted/40")}>
      {href ? (
        <a href={href} className="flex items-center gap-3 p-4">
          {content}
        </a>
      ) : (
        <div className="flex items-center gap-3 p-4">{content}</div>
      )}
    </Card>
  );
}

function ContactRow({ contact }: { contact: ClientContact }) {
  const email = contact.kind === "email";
  const Icon = email ? Mail : Phone;
  return (
    <li>
      <a
        href={email ? `mailto:${contact.value}` : `tel:${contact.value.replace(/\s+/g, "")}`}
        className="flex items-center gap-3 rounded-lg p-2 transition-colors hover:bg-muted/50"
      >
        <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-lg", toneChip[email ? "sky" : "emerald"])}>
          <Icon className="size-4" />
        </span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-medium text-foreground">{contact.value}</span>
          <span className="block text-xs text-muted-foreground">{contact.label ?? (email ? "Email" : "Phone")}</span>
        </span>
      </a>
    </li>
  );
}

function PersonCard({ person, primary }: { person: ClientPerson; primary: boolean }) {
  return (
    <li
      className={cn(
        "rounded-xl border p-4",
        primary ? "border-emerald-500/40 bg-emerald-500/[0.04]" : "bg-muted/20",
      )}
    >
      <div className="flex items-center gap-3">
        <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold", roleChip(person.role))}>
          {initials(person.name)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-foreground">{person.name}</p>
          <span className={cn("mt-0.5 inline-block rounded-full px-2 py-0.5 text-[11px] font-medium", roleChip(person.role))}>
            {person.role}
          </span>
        </div>
        {primary ? (
          <Star className="size-4 shrink-0 fill-emerald-500 text-emerald-500" aria-label="Primary contact" />
        ) : null}
      </div>
      <div className="mt-3 space-y-1 text-sm">
        {person.email ? (
          <a href={`mailto:${person.email}`} className="flex items-center gap-2 truncate text-muted-foreground hover:text-foreground">
            <Mail className="size-3.5 shrink-0" />
            {person.email}
          </a>
        ) : null}
        {person.phone ? (
          <a href={`tel:${person.phone.replace(/\s+/g, "")}`} className="flex items-center gap-2 text-muted-foreground hover:text-foreground">
            <Phone className="size-3.5 shrink-0" />
            {person.phone}
          </a>
        ) : null}
        {!person.email && !person.phone ? <p className="text-xs text-muted-foreground">No email or phone</p> : null}
      </div>
    </li>
  );
}

function maskTaxId(type: ClientRecord["tax_id_type"], number: string | null) {
  if (!number) return "Not on file";
  const label = type ? `${type} ` : "";
  if (number.length <= 4) return `${label}${number}`;
  return `${label}${"•".repeat(Math.min(number.length - 4, 12))}${number.slice(-4)}`;
}
