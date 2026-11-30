"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CheckCircle2, MessageSquare, PencilLine } from "lucide-react";
import { submitUpdateFeedback } from "@/lib/portal/client-project-actions";
import { relativeTime } from "@/components/studio/project/labels";
import { formatDate } from "@/lib/portal/format";
import type { ProjectUpdateRecord, UpdateFeedbackRecord } from "@/lib/portal/types";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const kindCopy: Record<UpdateFeedbackRecord["kind"], { label: string; icon: typeof CheckCircle2; tone: string }> = {
  approved: { label: "Approved", icon: CheckCircle2, tone: "text-primary" },
  changes_requested: { label: "Requested changes", icon: PencilLine, tone: "text-amber-600 dark:text-amber-400" },
  comment: { label: "Commented", icon: MessageSquare, tone: "text-muted-foreground" },
};

/** Read-only list of client feedback on one update. Used by admin and portal. */
export function UpdateFeedbackList({
  feedback,
  perspective,
}: {
  feedback: UpdateFeedbackRecord[];
  perspective: "admin" | "client";
}) {
  if (feedback.length === 0) return null;
  return (
    <ul className="space-y-2 rounded-lg border bg-muted/30 p-3">
      {feedback.map((item) => {
        const copy = kindCopy[item.kind];
        const Icon = copy.icon;
        return (
          <li key={item.id} className="text-sm">
            <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
              <Icon className={cn("size-3.5", copy.tone)} aria-hidden />
              <span className={cn("font-medium", copy.tone)}>{copy.label}</span>
              <span>
                {perspective === "admin" ? item.author_name || "Client" : item.author_name || "Your team"}
              </span>
              <time dateTime={item.created_at} title={formatDate(item.created_at)} suppressHydrationWarning>
                {relativeTime(item.created_at)}
              </time>
            </p>
            {item.body ? (
              <p className="mt-1 whitespace-pre-line break-words text-foreground">{item.body}</p>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

type Mode = "changes_requested" | "comment" | null;

/** Portal: approve a delivery or milestone, request changes, or leave a comment. */
export function ClientUpdateFeedback({
  update,
  feedback,
  enabled,
}: {
  update: ProjectUpdateRecord;
  feedback: UpdateFeedbackRecord[];
  enabled: boolean;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(null);
  const [body, setBody] = useState("");
  const [pending, startTransition] = useTransition();
  const approvable = update.kind === "delivery" || update.kind === "milestone";
  const approved = feedback.some((item) => item.kind === "approved");

  function send(kind: "approved" | "changes_requested" | "comment", text = "") {
    startTransition(async () => {
      const result = await submitUpdateFeedback(update.id, kind, text);
      if (result?.error) {
        toast.error(result.error);
        return;
      }
      toast.success(result?.notice ?? "Sent");
      setMode(null);
      setBody("");
      router.refresh();
    });
  }

  return (
    <div className="space-y-3 pt-1">
      <UpdateFeedbackList feedback={feedback} perspective="client" />
      {enabled ? (
        mode ? (
          <form
            className="space-y-2"
            onSubmit={(event) => {
              event.preventDefault();
              send(mode, body);
            }}
          >
            <Textarea
              value={body}
              onChange={(event) => setBody(event.target.value)}
              rows={3}
              maxLength={4000}
              autoFocus
              placeholder={
                mode === "changes_requested"
                  ? "What should change? Be as specific as you can."
                  : "Write a comment for the studio"
              }
            />
            <div className="flex gap-2">
              <Button type="submit" size="sm" disabled={pending || body.trim().length < 2}>
                {pending ? "Sending…" : mode === "changes_requested" ? "Send change request" : "Send comment"}
              </Button>
              <Button type="button" size="sm" variant="ghost" onClick={() => setMode(null)}>
                Cancel
              </Button>
            </div>
          </form>
        ) : (
          <div className="flex flex-wrap gap-2">
            {approvable && !approved ? (
              <Button size="sm" disabled={pending} onClick={() => send("approved")}>
                <CheckCircle2 />
                Approve
              </Button>
            ) : null}
            {approvable ? (
              <Button size="sm" variant="outline" disabled={pending} onClick={() => setMode("changes_requested")}>
                <PencilLine />
                Request changes
              </Button>
            ) : null}
            <Button size="sm" variant="ghost" disabled={pending} onClick={() => setMode("comment")}>
              <MessageSquare />
              Comment
            </Button>
          </div>
        )
      ) : null}
    </div>
  );
}
