import type { Metadata } from "next";
import { Blocked, PreviewNote } from "@/components/studio/Blocked";
import { EmailComposer } from "@/components/studio/email/EmailComposer";
import { BackLink, PageIntro } from "@/components/studio/ui";
import { isMailbox } from "@/lib/email/mailboxes";
import { showPreview } from "@/lib/portal/sample";
import { requireAdmin } from "@/lib/portal/session";

export const metadata: Metadata = {
  title: "New email · FullStack Studio CRM",
};

type Search = { to?: string; subject?: string; mailbox?: string; cc?: string };

export default async function NewEmailPage({ searchParams }: { searchParams: Promise<Search> }) {
  const session = await requireAdmin();
  const params = await searchParams;

  if (session.kind !== "ready" && !(session.kind === "unconfigured" && showPreview())) {
    return <Blocked session={session} />;
  }

  return (
    <>
      {session.kind !== "ready" ? (
        <>
          <Blocked session={session} />
          <PreviewNote />
        </>
      ) : null}
      <div className={session.kind !== "ready" ? "mt-8 space-y-6" : "space-y-6"}>
        <BackLink href="/admin/email">← Email</BackLink>
        <PageIntro title="New email" lede="Write a plain email or use the FullStack Studio branded design." />
        <section className="max-w-4xl rounded-[20px] border bg-card p-4 text-card-foreground shadow-sm dark:shadow-none sm:p-6">
          <EmailComposer
            defaultMailbox={params.mailbox && isMailbox(params.mailbox) ? params.mailbox : "info"}
            defaultTo={params.to ?? ""}
            defaultCc={params.cc ?? ""}
            defaultSubject={params.subject ?? ""}
          />
        </section>
      </div>
    </>
  );
}
