"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FileText, Loader2, SendHorizontal } from "lucide-react";
import { useActionState, useEffect, useMemo, useRef } from "react";
import { toast } from "sonner";
import {
  adminReply,
  markTicketRead,
  reopenTicket,
  replyToTicket,
  resolveTicket,
} from "@/lib/portal/ticket-actions";
import { formatDate } from "@/lib/portal/format";
import { formatBytes, PREVIEWABLE_IMAGE } from "@/lib/portal/ticket-limits";
import type {
  TicketActionState,
  TicketAttachmentRecord,
  TicketDetail,
  TicketMessageRecord,
} from "@/lib/portal/types";
import { Alert, BackLink, StatusBadge } from "@/components/studio/ui";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  TicketAttachButton,
  TicketAttachmentList,
  TicketChatDropZone,
  useTicketAttachments,
  type TicketAttachments,
} from "./TicketAttachmentPicker";
import { TicketTimeTracker } from "./TicketTimeTracker";

function linkify(text: string) {
  const urlRe = /(https?:\/\/[^\s]+)/g;
  const parts = text.split(urlRe);
  return parts.map((part, index) =>
    urlRe.test(part) ? (
      <a key={index} href={part} className="underline underline-offset-2" rel="noreferrer" target="_blank">
        {part}
      </a>
    ) : (
      part
    ),
  );
}

type FileLink = Pick<TicketAttachmentRecord, "id" | "file_name" | "download_url"> &
  Partial<Pick<TicketAttachmentRecord, "content_type" | "size_bytes">>;

type MessageWithFiles = TicketMessageRecord & { attachments?: FileLink[] };

function AttachmentList({ files }: { files: FileLink[] }) {
  const images = files.filter((file) => file.content_type && PREVIEWABLE_IMAGE.test(file.content_type));
  const others = files.filter((file) => !images.includes(file));
  return (
    <div className="mt-3 space-y-2">
      {images.length ? (
        <div className="flex flex-wrap gap-2">
          {images.map((file) => (
            <a
              key={file.id}
              href={file.download_url}
              target="_blank"
              rel="noreferrer"
              className="block overflow-hidden rounded-md border"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- auth-gated redirect to a signed R2 URL */}
              <img
                src={file.download_url}
                alt={file.file_name}
                loading="lazy"
                className="size-[72px] object-cover sm:size-24"
              />
            </a>
          ))}
        </div>
      ) : null}
      {others.length ? (
        <ul className="flex flex-wrap gap-2 text-xs">
          {others.map((file) => (
            <li key={file.id}>
              <a
                href={file.download_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex max-w-[16rem] items-center gap-1.5 rounded-md border bg-background px-2 py-1 hover:bg-muted"
              >
                <FileText className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
                <span className="truncate">{file.file_name}</span>
                {file.size_bytes ? (
                  <span className="shrink-0 text-muted-foreground">{formatBytes(file.size_bytes)}</span>
                ) : null}
              </a>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

/** Uploads picked files after a reply is saved, then refreshes the thread. */
function useReplyUploads(
  state: TicketActionState,
  files: TicketAttachments,
  onUpdated?: () => void,
) {
  const router = useRouter();
  const handled = useRef<TicketActionState>(null);

  useEffect(() => {
    if (!state || handled.current === state) return;
    handled.current = state;
    if (state.error) {
      toast.error(state.error);
      return;
    }
    if (!state.notice) return;
    const finish = () => {
      router.refresh();
      onUpdated?.();
    };
    if (!files.count || !state.ticketId || !state.messageId) {
      toast.success(state.notice);
      finish();
      return;
    }
    void files.upload(state.ticketId, state.messageId).then((result) => {
      if (result.failed) toast.warning(`${result.failed} file(s) failed to upload. Try attaching them again.`);
      else toast.success(state.notice);
      files.clear();
      finish();
    });
  }, [state, files, router, onUpdated]);
}

function MessageLine({
  message,
  perspective = "client",
}: {
  message: MessageWithFiles;
  perspective?: "client" | "admin";
}) {
  if (message.kind === "event") {
    const event = message.event;
    const to = event && typeof event.to === "string" ? event.to.replace(/_/g, " ") : "updated";
    return (
      <p className="text-center text-xs text-muted-foreground">
        Status changed to {to} · {formatDate(message.created_at)}
      </p>
    );
  }

  const fromClient = message.author_role === "client";
  const mine = perspective === "client" ? fromClient : !fromClient;
  const internal = message.kind === "internal_note";
  const label = internal
    ? "Internal note · only the studio sees this"
    : fromClient
      ? perspective === "admin"
        ? "Client"
        : "You"
      : message.author_name ?? "FullStack Studio";

  return (
    <div
      className={cn(
        "max-w-[92%] rounded-lg border px-4 py-3 text-sm",
        internal &&
          "border-amber-200/80 bg-amber-50/80 text-amber-950 dark:border-amber-800 dark:bg-amber-950/45 dark:text-amber-50",
        !internal && mine && "ml-auto bg-muted/50 text-foreground",
        !internal && !mine && "bg-background text-foreground",
      )}
    >
      <p
        className={cn(
          "text-xs text-muted-foreground",
          internal && "text-amber-800/80 dark:text-amber-200/70",
        )}
      >
        {label} · {formatDate(message.created_at)}
      </p>
      {message.body ? <p className="mt-2 whitespace-pre-line break-words">{linkify(message.body)}</p> : null}
      {message.attachments?.length ? <AttachmentList files={message.attachments} /> : null}
    </div>
  );
}

export function TicketConversation({
  detail,
  backHref,
  mode,
  embedded = false,
  onUpdated,
}: {
  detail: TicketDetail;
  backHref: string;
  mode: "client" | "admin";
  /** Compact layout for dialogs — no back link, denser header. */
  embedded?: boolean;
  /** Called after a successful reply / note so parent popups can reload. */
  onUpdated?: () => void;
}) {
  const router = useRouter();
  const { ticket, messages } = detail;
  const timeSessions = detail.timeSessions ?? [];
  const timeTotalSeconds = detail.timeTotalSeconds ?? 0;
  const boundReply = useMemo(() => replyToTicket.bind(null, ticket.number), [ticket.number]);
  const boundAdmin = useMemo(() => adminReply.bind(null, ticket.number), [ticket.number]);
  const [replyState, replyAction, replyPending] = useActionState(boundReply, null);
  const [adminState, adminAction, adminPending] = useActionState(boundAdmin, null);
  const clientFiles = useTicketAttachments();
  const adminFiles = useTicketAttachments();
  useReplyUploads(replyState, clientFiles, onUpdated);
  useReplyUploads(adminState, adminFiles, onUpdated);

  useEffect(() => {
    void markTicketRead(ticket.number, mode === "client" ? "client" : "studio");
  }, [ticket.number, mode]);

  const closed = ticket.status === "closed";
  const canClientReply = mode === "client" && !closed;
  const clientBusy = replyPending || clientFiles.uploading;
  const adminBusy = adminPending || adminFiles.uploading;

  // The first client message repeats the description; show its files under "Original request" instead.
  const opening = messages.find(
    (message) =>
      message.author_role === "client" && message.kind === "reply" && message.body === ticket.description,
  );

  const internalNotes = messages.filter((message) => message.kind === "internal_note");
  const thread = messages.filter((message) => {
    if (message.id === opening?.id) return false;
    if (mode === "client" && message.kind === "internal_note") return false;
    // Popup keeps notes under the request; full page keeps them in the thread.
    if (embedded && message.kind === "internal_note") return false;
    return true;
  });

  const files = mode === "client" ? clientFiles : adminFiles;
  const busy = mode === "client" ? clientBusy : adminBusy;
  const sending = files.uploading || replyPending || adminPending;

  const replyForm =
    mode === "client" && closed ? (
      <p className="text-sm text-muted-foreground">
        This ticket is closed.{" "}
        <Link href="/portal/tickets/new" className="underline underline-offset-2">
          Open a new ticket
        </Link>
        .
      </p>
    ) : (
      <form
        action={mode === "client" ? replyAction : adminAction}
        className="space-y-3 border-t pt-4"
      >
        {mode === "admin" ? <input type="hidden" name="kind" value="reply" /> : null}
        {(mode === "client" ? replyState : adminState)?.error ? (
          <Alert tone="error">{(mode === "client" ? replyState : adminState)?.error}</Alert>
        ) : null}
        <div className="relative">
          <Textarea
            name="body"
            rows={1}
            className="min-h-0 resize-none py-2.5 pl-10 pr-11"
            placeholder={mode === "client" ? "Write a reply" : "Reply to the client"}
            required={!files.count}
          />
          <TicketAttachButton
            attachments={files}
            disabled={busy || (mode === "client" && !canClientReply)}
            className="absolute left-1.5 top-1/2 -translate-y-1/2"
          />
          <Button
            type="submit"
            size="icon"
            variant="ghost"
            disabled={busy || (mode === "client" && !canClientReply)}
            className="absolute right-1 top-1/2 size-8 -translate-y-1/2 text-foreground"
            aria-label={sending ? "Sending" : "Send"}
          >
            {sending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <SendHorizontal className="size-4" />
            )}
          </Button>
        </div>
        <TicketAttachmentList attachments={files} disabled={busy} />
      </form>
    );

  if (embedded) {
    return (
      <div className="grid h-full min-h-0 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,24rem)]">
        <section className="flex min-h-0 min-w-0 flex-col overflow-hidden">
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto pr-1">
            <div className="space-y-2">
              <h1 className="text-lg font-semibold tracking-tight">{ticket.title}</h1>
              {ticket.project_name ? (
                <p className="text-sm text-muted-foreground">{ticket.project_name}</p>
              ) : null}
            </div>
            <div className="rounded-lg border bg-muted/30 p-4">
              <p className="whitespace-pre-line break-words text-sm leading-relaxed">{ticket.description}</p>
              {opening?.attachments?.length ? <AttachmentList files={opening.attachments} /> : null}
            </div>

            {mode === "admin" ? (
              <>
                <div className="space-y-3 border-t pt-4">
                  <TicketTimeTracker
                    ticketNumber={ticket.number}
                    sessions={timeSessions}
                    totalSeconds={timeTotalSeconds}
                    onUpdated={onUpdated}
                  />
                </div>
                <div className="space-y-3 border-t pt-4">
                  <h2 className="text-sm font-medium">Internal notes</h2>
                  {internalNotes.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No internal notes yet.</p>
                  ) : (
                    <div className="space-y-3">
                      {internalNotes.map((message) => (
                        <MessageLine key={message.id} message={message} perspective="admin" />
                      ))}
                    </div>
                  )}
                  <form action={adminAction} className="space-y-2">
                    <input type="hidden" name="kind" value="internal_note" />
                    <div className="relative">
                      <Textarea
                        name="body"
                        rows={1}
                        required
                        placeholder="Add an internal note…"
                        className="min-h-0 resize-none py-2.5 pr-11"
                      />
                      <Button
                        type="submit"
                        size="icon"
                        variant="ghost"
                        disabled={adminPending}
                        className="absolute right-1 top-1/2 size-8 -translate-y-1/2 text-foreground"
                        aria-label={adminPending ? "Saving note" : "Save note"}
                      >
                        {adminPending ? (
                          <Loader2 className="size-4 animate-spin" />
                        ) : (
                          <SendHorizontal className="size-4" />
                        )}
                      </Button>
                    </div>
                  </form>
                </div>
              </>
            ) : null}
          </div>
        </section>

        <TicketChatDropZone
          attachments={files}
          disabled={busy || (mode === "client" && !canClientReply)}
          className="flex min-h-0 flex-col overflow-hidden rounded-xl border bg-card"
        >
          <div className="shrink-0 border-b px-4 py-3">
            <h2 className="text-sm font-medium">Conversation</h2>
          </div>
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
            {thread.length === 0 ? (
              <p className="text-sm text-muted-foreground">No replies yet. Drop files here or use the clip.</p>
            ) : (
              thread.map((message) => (
                <MessageLine key={message.id} message={message} perspective={mode} />
              ))
            )}
          </div>
          <div className="shrink-0 px-4 pb-4">{replyForm}</div>
        </TicketChatDropZone>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <BackLink href={backHref}>Back to tickets</BackLink>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="font-mono text-[13px] text-muted-foreground">{ticket.number}</p>
          <h1 className="text-2xl font-semibold tracking-tight">{ticket.title}</h1>
          <p className="text-sm text-muted-foreground">
            {ticket.project_name ?? "General"} · Opened {formatDate(ticket.created_at)}
          </p>
        </div>
        <StatusBadge status={ticket.status} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_260px]">
        <TicketChatDropZone
          attachments={files}
          disabled={busy || (mode === "client" && !canClientReply)}
        >
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Conversation</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-lg border bg-muted/30 p-4">
                <p className="text-xs font-medium text-muted-foreground">Original request</p>
                <p className="mt-2 whitespace-pre-line break-words text-sm">{ticket.description}</p>
                {opening?.attachments?.length ? <AttachmentList files={opening.attachments} /> : null}
              </div>
              {thread.map((message) => (
                <MessageLine key={message.id} message={message} perspective={mode} />
              ))}
            </CardContent>
          </Card>
        </TicketChatDropZone>

        <aside className="space-y-4">
          <Card>
            <CardContent className="space-y-3 p-4 text-sm">
              <div>
                <span className="text-muted-foreground">Status</span>
                <br />
                <StatusBadge status={ticket.status} className="mt-1" />
              </div>
              {mode === "admin" ? (
                <TicketTimeTracker
                  ticketNumber={ticket.number}
                  sessions={timeSessions}
                  totalSeconds={timeTotalSeconds}
                  onUpdated={() => {
                    router.refresh();
                    onUpdated?.();
                  }}
                />
              ) : null}
              {mode === "client" && ticket.project_id ? (
                <div>
                  <span className="text-muted-foreground">Project</span>
                  <br />
                  <Link
                    href={`/portal/projects/${ticket.project_id}`}
                    className="font-medium hover:underline"
                  >
                    {ticket.project_name ?? "View project"}
                  </Link>
                </div>
              ) : null}
              {mode === "client" && detail.linkedTask ? (
                <div>
                  <span className="text-muted-foreground">Tracked as task</span>
                  <Link
                    href={`/portal/projects/${detail.linkedTask.project_id}#tasks`}
                    className="mt-1 block font-medium hover:underline"
                  >
                    {detail.linkedTask.title}
                  </Link>
                  <StatusBadge status={detail.linkedTask.status} className="mt-1" />
                </div>
              ) : null}
              {mode === "client" && ticket.status === "awaiting_client" ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() =>
                    void resolveTicket(ticket.number).then((result) => {
                      if (result?.notice) toast.success(result.notice);
                      if (result?.error) toast.error(result.error);
                      router.refresh();
                    })
                  }
                >
                  Mark resolved
                </Button>
              ) : null}
              {mode === "client" && (ticket.status === "resolved" || ticket.status === "closed") ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() =>
                    void reopenTicket(ticket.number).then((result) => {
                      if (result?.notice) toast.success(result.notice);
                      if (result?.error) toast.error(result.error);
                      router.refresh();
                    })
                  }
                >
                  Reopen
                </Button>
              ) : null}
            </CardContent>
          </Card>
        </aside>
      </div>

      {replyForm}
    </div>
  );
}