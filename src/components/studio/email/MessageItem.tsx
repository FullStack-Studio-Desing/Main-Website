import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { mailboxInfo, isMailbox } from "@/lib/email/mailboxes";
import { AttachmentButton } from "@/components/studio/email/AttachmentButton";
import { EmailHtmlFrame } from "@/components/studio/email/EmailHtmlFrame";
import { DeliveryChip } from "@/components/studio/email/MailboxChip";
import { attachmentList, type MessageView } from "@/components/studio/email/types";
import { ToneIcon } from "@/components/studio/ui";

function when(iso: string) {
  return new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

/** Plain text fallback rendered safely (no HTML) when an email has no HTML part. */
function TextBody({ text }: { text: string }) {
  return <div className="whitespace-pre-wrap break-words rounded-xl bg-white px-4 py-3 text-sm leading-relaxed text-neutral-800">{text}</div>;
}

/** One email in a conversation: header (who, when, status) and the body in a sandboxed frame. */
export function MessageItem({ message, preview = false }: { message: MessageView; preview?: boolean }) {
  const inbound = message.direction === "in";
  const attachments = attachmentList(message.attachments);
  const sender = inbound
    ? message.from_name || message.from_address
    : `Sent from ${message.mailbox && isMailbox(message.mailbox) ? mailboxInfo(message.mailbox).label : "the studio"}`;

  return (
    <article className="overflow-hidden rounded-[20px] border bg-card text-card-foreground shadow-sm dark:shadow-none">
      <header className="flex flex-wrap items-start gap-3 px-4 py-3.5 sm:px-5">
        <ToneIcon icon={inbound ? <ArrowDownLeft /> : <ArrowUpRight />} tone={inbound ? "sky" : "emerald"} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{sender}</p>
          <p className="truncate text-xs text-muted-foreground">
            {inbound ? `${message.from_address} → ` : "To "}
            {[...message.to_addresses, ...message.cc_addresses].join(", ")}
          </p>
        </div>
        <div className="flex w-full flex-wrap items-center gap-1.5 pl-12 sm:w-auto sm:shrink-0 sm:justify-end sm:pl-0">
          {!inbound && message.style ? (
            <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold capitalize text-muted-foreground">{message.style}</span>
          ) : null}
          {!inbound ? <DeliveryChip status={message.status} /> : null}
          <time dateTime={message.created_at} className="text-xs tabular-nums text-muted-foreground">
            {when(message.created_at)}
          </time>
        </div>
      </header>
      <div className="border-t bg-white p-2 sm:p-3">
        {message.html ? (
          <EmailHtmlFrame html={message.html} title={`Email from ${message.from_address}`} minHeight={80} />
        ) : (
          <TextBody text={message.text || "(empty message)"} />
        )}
      </div>
      {attachments.length ? (
        <div className="flex flex-wrap gap-2 border-t px-4 py-3 sm:px-5">
          {attachments.map((attachment) => (
            <AttachmentButton key={attachment.id} messageId={message.id} attachment={attachment} disabled={preview} />
          ))}
        </div>
      ) : null}
    </article>
  );
}
