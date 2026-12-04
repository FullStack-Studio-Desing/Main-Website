import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Archive, ArchiveRestore } from "lucide-react";
import { Blocked, PreviewNote } from "@/components/studio/Blocked";
import { ConfirmForm } from "@/components/studio/ConfirmForm";
import { EmailComposer } from "@/components/studio/email/EmailComposer";
import { MailboxChip } from "@/components/studio/email/MailboxChip";
import { MarkThreadRead } from "@/components/studio/email/MarkThreadRead";
import { MessageItem } from "@/components/studio/email/MessageItem";
import { sampleEmailMessages, sampleEmailThreads } from "@/components/studio/email/sample";
import type { MessageView, ThreadView } from "@/components/studio/email/types";
import { BackLink } from "@/components/studio/ui";
import { Button } from "@/components/ui/button";
import { isMailbox } from "@/lib/email/mailboxes";
import { deleteThread, setThreadArchived } from "@/lib/portal/email-actions";
import { showPreview } from "@/lib/portal/sample";
import { requireAdmin } from "@/lib/portal/session";
import { isUuid } from "@/lib/portal/validators";
import { getThread } from "@/server/email/store";

export const metadata: Metadata = {
  title: "Email · FullStack Studio CRM",
};

type Props = { params: Promise<{ id: string }> };

export default async function EmailThreadPage({ params }: Props) {
  const { id } = await params;
  const session = await requireAdmin();

  if (session.kind !== "ready") {
    if (session.kind === "unconfigured" && showPreview()) {
      const thread = sampleEmailThreads.find((item) => item.id === id) ?? sampleEmailThreads[0];
      return (
        <>
          <Blocked session={session} />
          <PreviewNote />
          <div className="mt-8">
            <ThreadPage thread={thread} messages={thread.id === "sample-email-1" ? sampleEmailMessages : []} preview />
          </div>
        </>
      );
    }
    return <Blocked session={session} />;
  }

  if (!isUuid(id)) notFound();
  const result = await getThread(id);
  if (!result) notFound();
  return <ThreadPage thread={result.thread} messages={result.messages} />;
}

function ThreadPage({ thread, messages, preview = false }: { thread: ThreadView; messages: MessageView[]; preview?: boolean }) {
  const archived = Boolean(thread.archived_at);
  const mailbox = isMailbox(thread.mailbox) ? thread.mailbox : "info";

  return (
    <div className="space-y-6">
      {!preview && thread.unread_count > 0 ? <MarkThreadRead threadId={thread.id} /> : null}
      <BackLink href="/admin/email">← Email</BackLink>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{thread.subject || "(no subject)"}</h1>
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <MailboxChip mailbox={thread.mailbox} />
            <span className="break-all">{thread.participants.join(", ")}</span>
            {thread.client_id && thread.client_name ? (
              <Link href={`/admin/clients/${thread.client_id}`} className="font-medium text-foreground hover:underline">
                {thread.client_name}
              </Link>
            ) : null}
          </div>
        </div>
        {!preview ? (
          <div className="flex items-center gap-1">
            <form
              action={async () => {
                "use server";
                await setThreadArchived(thread.id, !archived);
              }}
            >
              <Button type="submit" variant="outline" size="sm">
                {archived ? <ArchiveRestore /> : <Archive />}
                {archived ? "Move to inbox" : "Archive"}
              </Button>
            </form>
            <ConfirmForm
              action={async () => {
                "use server";
                await deleteThread(thread.id);
              }}
              message={`Delete “${thread.subject || "this conversation"}” and all its emails from the CRM? Emails already sent stay in the recipients' inboxes.`}
              label="Delete"
            />
          </div>
        ) : null}
      </div>

      <div className="space-y-4">
        {messages.map((message) => (
          <MessageItem key={message.id} message={message} preview={preview} />
        ))}
      </div>

      <section className="rounded-[20px] border bg-card p-4 text-card-foreground shadow-sm dark:shadow-none sm:p-5">
        <h2 className="mb-4 text-lg font-semibold tracking-tight">Reply</h2>
        <EmailComposer reply threadId={thread.id} defaultMailbox={mailbox} defaultTo={thread.participants.join(", ")} />
      </section>
    </div>
  );
}
