"use client";

import { useState, useTransition } from "react";
import { LoaderCircle, Paperclip } from "lucide-react";
import { getInboundAttachmentUrl } from "@/lib/portal/email-actions";
import { cn } from "@/lib/utils";

function size(bytes: number) {
  if (bytes >= 1_048_576) return `${(bytes / 1_048_576).toFixed(1)} MB`;
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${bytes} B`;
}

/** Inbound attachment: asks the server for a fresh, short-lived download link, then opens it. */
export function AttachmentButton({
  messageId,
  attachment,
  disabled = false,
}: {
  messageId: string;
  attachment: { id: string; filename: string | null; size: number };
  /** Preview data has no file behind it. */
  disabled?: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <span className="inline-flex flex-col">
      <button
        type="button"
        disabled={pending || disabled}
        onClick={() =>
          startTransition(async () => {
            // Open the tab first so popup blockers allow it, then point it at the link.
            const tab = window.open("", "_blank");
            const result = await getInboundAttachmentUrl(messageId, attachment.id);
            if ("url" in result) {
              if (tab) tab.location.href = result.url;
              else window.location.href = result.url;
              setError(null);
            } else {
              tab?.close();
              setError(result.error);
            }
          })
        }
        className={cn(
          "inline-flex max-w-full items-center gap-2 rounded-xl border bg-background px-3 py-2 text-left text-sm transition-colors hover:bg-muted/60 disabled:opacity-60",
        )}
      >
        {pending ? <LoaderCircle className="size-4 shrink-0 animate-spin" /> : <Paperclip className="size-4 shrink-0 text-muted-foreground" />}
        <span className="min-w-0 truncate font-medium">{attachment.filename || "Attachment"}</span>
        <span className="shrink-0 text-xs text-muted-foreground">{size(attachment.size)}</span>
      </button>
      {error ? <span className="mt-1 text-xs text-destructive">{error}</span> : null}
    </span>
  );
}
