import Link from "next/link";
import { Inbox, Send } from "lucide-react";
import { relativeTime } from "@/components/studio/project/labels";
import { MailboxChip } from "@/components/studio/email/MailboxChip";
import type { EmailView, ThreadView } from "@/components/studio/email/types";
import { EmptyState, ToneIcon } from "@/components/studio/ui";
import { cn } from "@/lib/utils";

const emptyCopy: Record<EmailView, { title: string; description: string }> = {
  inbox: { title: "No emails yet", description: "Replies to emails you send from Tech, Sales, or Info land here." },
  sent: { title: "Nothing sent yet", description: "Compose an email to a client or lead to start a conversation." },
  archived: { title: "Nothing archived", description: "Archive a conversation to tidy up the inbox." },
  all: { title: "No conversations yet", description: "Compose an email to get started." },
};

/** Conversation rows: who, subject, latest snippet, mailbox, client, and when. */
export function ThreadList({
  threads,
  view,
  now = Date.now(),
}: {
  threads: ThreadView[];
  view: EmailView;
  now?: number;
}) {
  if (threads.length === 0) {
    const copy = emptyCopy[view];
    return <EmptyState icon={<Inbox />} title={copy.title} description={copy.description} className="rounded-[20px]" />;
  }

  return (
    <ul className="divide-y overflow-hidden rounded-[20px] border bg-card text-card-foreground shadow-sm dark:shadow-none">
      {threads.map((thread) => {
        const unread = thread.unread_count > 0;
        const who = thread.participants.join(", ") || "No recipients";
        const client = thread.client_name;
        return (
          <li key={thread.id}>
            <Link
              href={`/admin/email/${thread.id}`}
              className="flex items-start gap-3 px-4 py-3.5 transition-colors hover:bg-muted/60 sm:px-5"
            >
              <span className="relative mt-0.5">
                <ToneIcon icon={thread.last_direction === "in" ? <Inbox /> : <Send />} tone={unread ? "sky" : "slate"} />
                {unread ? (
                  <span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full border-2 border-card bg-sky-500" aria-label="Unread" />
                ) : null}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className={cn("min-w-0 flex-1 truncate text-sm", unread ? "font-bold" : "font-medium")}>{who}</span>
                  <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{relativeTime(thread.last_message_at, now)}</span>
                </span>
                <span className={cn("block truncate text-sm", unread ? "font-semibold text-foreground" : "text-foreground/90")}>
                  {thread.subject || "(no subject)"}
                </span>
                {thread.snippet ? <span className="block truncate text-xs text-muted-foreground">{thread.snippet}</span> : null}
                <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <MailboxChip mailbox={thread.mailbox} />
                  {client ? (
                    <span className="inline-flex max-w-[14rem] items-center truncate rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                      {client}
                    </span>
                  ) : null}
                  {unread && thread.unread_count > 1 ? (
                    <span className="rounded-full bg-sky-500/15 px-2 py-0.5 text-[11px] font-semibold text-sky-700 dark:text-sky-300">
                      {thread.unread_count} new
                    </span>
                  ) : null}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
