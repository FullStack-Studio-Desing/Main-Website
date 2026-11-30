"use client";

import { createTicket } from "@/lib/portal/ticket-actions";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { Alert, Field } from "@/components/studio/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import type { ProjectRecord, TicketCategory } from "@/lib/portal/types";
import {
  TicketAttachButton,
  TicketAttachmentList,
  useTicketAttachments,
} from "./TicketAttachmentPicker";

export type TicketFormDefaults = {
  projectId?: string;
  category?: TicketCategory;
  title?: string;
  description?: string;
};

export function TicketForm({
  projects,
  defaults = {},
}: {
  projects: ProjectRecord[];
  defaults?: TicketFormDefaults;
}) {
  const router = useRouter();
  const [state, action, pending] = useActionState(createTicket, null);
  const attachments = useTicketAttachments();
  const handled = useRef<typeof state>(null);

  useEffect(() => {
    if (!state?.number || handled.current === state) return;
    handled.current = state;
    const { number, ticketId, messageId } = state;
    const go = () => router.push(`/portal/tickets/${number}`);

    if (!attachments.count || !ticketId || !messageId) {
      toast.success(state.notice);
      go();
      return;
    }
    void attachments.upload(ticketId, messageId).then((result) => {
      if (result.failed) {
        toast.warning(
          `Ticket ${number} opened. ${result.failed} file(s) failed to upload. Add them in a reply.`,
        );
      } else {
        toast.success(state.notice);
      }
      go();
    });
  }, [state, router, attachments]);

  const busy = pending || attachments.uploading;

  return (
    <form action={action} className="space-y-6">
      {state?.error ? <Alert tone="error">{state.error}</Alert> : null}
      {state?.notice ? <Alert tone="notice">{state.notice}</Alert> : null}
      <Card>
        <CardContent className="space-y-4 p-6 pt-6">
          <Field label="Project" hint="General is fine when the ticket is not about one project.">
            <select
              name="project_id"
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              defaultValue={defaults.projectId ?? ""}
            >
              <option value="">General (not about a project)</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </select>
          </Field>
          {defaults.category ? (
            <input type="hidden" name="category" value={defaults.category} />
          ) : null}
          <Field label="Title">
            <Input
              name="title"
              required
              maxLength={140}
              placeholder="Short summary"
              defaultValue={defaults.title}
            />
          </Field>
          <Field label="Description" hint="Drop files on this field or use the paperclip.">
            <div
              className="relative"
              onDragOver={(event) => {
                event.preventDefault();
              }}
              onDrop={(event) => {
                event.preventDefault();
                if (!busy && event.dataTransfer.files.length) attachments.add(event.dataTransfer.files);
              }}
            >
              <Textarea
                name="description"
                required
                defaultValue={defaults.description}
                rows={6}
                className="min-h-[8rem] pb-10 pl-10"
              />
              <TicketAttachButton
                attachments={attachments}
                disabled={busy}
                className="absolute bottom-2 left-2"
              />
            </div>
            <TicketAttachmentList attachments={attachments} disabled={busy} />
          </Field>
          <Button type="submit" disabled={busy}>
            {attachments.uploading ? "Uploading files…" : pending ? "Opening…" : "Open ticket"}
          </Button>
        </CardContent>
      </Card>
    </form>
  );
}