import type { Metadata } from "next";
import Link from "next/link";
import { PenSquare, Search, Settings2 } from "lucide-react";
import { Blocked, PreviewNote, QueryError } from "@/components/studio/Blocked";
import { ThreadList } from "@/components/studio/email/ThreadList";
import { sampleEmailThreads } from "@/components/studio/email/sample";
import { EMAIL_VIEWS, isEmailView, type EmailView, type ThreadView } from "@/components/studio/email/types";
import { Alert, PageIntro } from "@/components/studio/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MAILBOXES, isMailbox, type Mailbox } from "@/lib/email/mailboxes";
import { showPreview } from "@/lib/portal/sample";
import { requireAdmin } from "@/lib/portal/session";
import { emailSetupStatus, listThreads } from "@/server/email/store";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Email · FullStack Studio CRM",
};

type Search = { view?: string; mailbox?: string; q?: string };

export default async function AdminEmailPage({ searchParams }: { searchParams: Promise<Search> }) {
  const session = await requireAdmin();
  const params = await searchParams;
  const view: EmailView = isEmailView(params.view) ? params.view : "inbox";
  const mailbox = params.mailbox && isMailbox(params.mailbox) ? params.mailbox : undefined;
  const query = params.q?.trim() ?? "";

  if (session.kind !== "ready") {
    if (session.kind === "unconfigured" && showPreview()) {
      const threads = sampleEmailThreads.filter(
        (thread) =>
          (!mailbox || thread.mailbox === mailbox) &&
          (view === "all" ||
            (view === "archived" ? thread.archived_at : !thread.archived_at && (view === "inbox" ? thread.last_direction === "in" : thread.last_direction === "out"))),
      );
      return (
        <>
          <Blocked session={session} />
          <PreviewNote />
          <div className="mt-8">
            <EmailInbox threads={threads} view={view} mailbox={mailbox} query={query} receiving />
          </div>
        </>
      );
    }
    return <Blocked session={session} />;
  }

  const [result, setup] = await Promise.all([listThreads({ view, mailbox, query: query || undefined, limit: 200 }), emailSetupStatus()]);
  if (!result.ok) {
    if (result.reason === "schema") {
      return (
        <div className="space-y-6">
          <PageIntro title="Email" lede="Send and receive email from Tech, Sales, and Info." />
          <Alert tone="error">
            Run <code className="font-mono text-[13px]">supabase/migrations/20261204220000_admin_email.sql</code> in Supabase to turn on Email.
          </Alert>
        </div>
      );
    }
    return <QueryError reason="error" />;
  }

  const receiving = Boolean(setup.domain && setup.domain.status === "verified" && setup.webhook);
  return <EmailInbox threads={result.data} view={view} mailbox={mailbox} query={query} receiving={receiving} />;
}

/** Builds a list URL keeping the other filters. */
function hrefFor(current: { view: EmailView; mailbox?: Mailbox; query: string }, change: Partial<{ view: EmailView; mailbox: Mailbox | null }>) {
  const view = change.view ?? current.view;
  const mailbox = change.mailbox === null ? undefined : (change.mailbox ?? current.mailbox);
  const params = new URLSearchParams();
  if (view !== "inbox") params.set("view", view);
  if (mailbox) params.set("mailbox", mailbox);
  if (current.query) params.set("q", current.query);
  const qs = params.toString();
  return `/admin/email${qs ? `?${qs}` : ""}`;
}

function EmailInbox({
  threads,
  view,
  mailbox,
  query,
  receiving,
}: {
  threads: ThreadView[];
  view: EmailView;
  mailbox?: Mailbox;
  query: string;
  receiving: boolean;
}) {
  const current = { view, mailbox, query };
  const pill = (active: boolean) =>
    cn(
      "inline-flex h-9 items-center rounded-full px-4 text-sm transition-colors",
      active ? "bg-background font-semibold text-foreground shadow-sm dark:bg-secondary" : "text-muted-foreground hover:text-foreground",
    );
  const chip = (active: boolean) =>
    cn(
      "inline-flex h-8 items-center rounded-full border px-3 text-xs font-semibold transition-colors",
      active ? "border-primary bg-primary/10 text-foreground" : "text-muted-foreground hover:bg-muted/60",
    );

  return (
    <div className="space-y-6">
      <PageIntro
        title="Email"
        lede="Send and receive email from Tech, Sales, and Info."
        action={
          <>
            <Button asChild variant="outline">
              <Link href="/admin/email/setup">
                <Settings2 />
                Setup
              </Link>
            </Button>
            <Button asChild>
              <Link href={`/admin/email/new${mailbox ? `?mailbox=${mailbox}` : ""}`}>
                <PenSquare />
                Compose
              </Link>
            </Button>
          </>
        }
      />

      {!receiving ? (
        <div className="flex flex-wrap items-center gap-3 rounded-[20px] border border-amber-500/30 bg-amber-500/5 px-4 py-3 text-sm">
          <p className="min-w-0 flex-1 text-muted-foreground">
            Sending works now. To get replies in this inbox, finish the receiving setup (one DNS record).
          </p>
          <Button asChild size="sm" variant="outline">
            <Link href="/admin/email/setup">Finish setup</Link>
          </Button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-3 rounded-[20px] border bg-muted/40 px-4 py-3 text-sm">
          <p className="min-w-0 flex-1 text-muted-foreground">
            Replies to mail you send land here automatically. New mail to tech@ / sales@ / info@ only appears if each
            Hostinger mailbox forwards to the reply subdomain — if only Sales works, add the Tech and Info forwards in
            Setup.
          </p>
          <Button asChild size="sm" variant="outline">
            <Link href="/admin/email/setup">Mailbox forwards</Link>
          </Button>
        </div>
      )}

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
          <nav aria-label="Folders" className="inline-flex w-max rounded-full bg-muted p-1">
            {EMAIL_VIEWS.map((item) => (
              <Link key={item.id} href={hrefFor(current, { view: item.id })} className={pill(view === item.id)} aria-current={view === item.id ? "page" : undefined}>
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
        <form action="/admin/email" className="relative w-full lg:max-w-xs">
          {view !== "inbox" ? <input type="hidden" name="view" value={view} /> : null}
          {mailbox ? <input type="hidden" name="mailbox" value={mailbox} /> : null}
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input name="q" defaultValue={query} placeholder="Search subject, text, or address" className="pl-9" aria-label="Search email" />
        </form>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <Link href={hrefFor(current, { mailbox: null })} className={chip(!mailbox)}>
          All mailboxes
        </Link>
        {MAILBOXES.map((box) => (
          <Link key={box.id} href={hrefFor(current, { mailbox: box.id })} className={chip(mailbox === box.id)} title={box.address}>
            {box.label}
          </Link>
        ))}
      </div>

      <ThreadList threads={threads} view={view} />
    </div>
  );
}
