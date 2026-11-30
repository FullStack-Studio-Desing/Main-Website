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
  bare = false,
  onCreated,
}: {
  projects: Pick<ProjectRecord, "id" | "name" | "status">[];
  defaults?: TicketFormDefaults;
  /** Drop the card chrome, e.g. inside a dialog. */
  bare?: boolean;
  /** Called once the ticket exists, before navigating to it. */
  onCreated?: () => void;
}) {
  const router = useRouter();
  const [state, action, pending] = useActionState(createTicket, null);
  const attachments = useTicketAttachments();
  const handled = useRef<typeof state>(null);

  useEffect(() => {
    if (!state?.number || handled.current === state) return;
    handled.current = state;
    const { number, ticketId, messageId } = state;
    const go = () => {
      onCreated?.();
      router.push(`/portal/tickets/${number}`);
    };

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
  }, [state, router, attachments, onCreated]);

  const busy = pending || attachments.uploading;

  return (
    <form action={action} className="space-y-6">
      {state?.error ? <Alert tone="error">{state.error}</Alert> : null}
      {state?.notice ? <Alert tone="notice">{state.notice}</Alert> : null}
      <Shell bare={bare}>
          <Field
            label="Project"
            hint="Tickets on a project go straight onto its task list, so you can follow the progress there."
          >
            <select
              name="project_id"
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              defaultValue={defaults.projectId ?? defaultProject(projects)}
            >
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
              <option value="">General (not about a project)</option>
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
      </Shell>
    </form>
  );
}
function Shell({ bare, children }: { bare: boolean; children: React.ReactNode }) {
  if (bare) return <div className="space-y-4">{children}</div>;
  return (
    <Card>
      <CardContent className="space-y-4 p-6 pt-6">{children}</CardContent>
    </Card>
  );
}

/** Pre-select the first project that is still in flight, else the first one. */
function defaultProject(projects: Pick<ProjectRecord, "id" | "status">[]) {
  const open = projects.find((project) => ["active", "planning", "paused"].includes(project.status));
  return (open ?? projects[0])?.id ?? "";
}
