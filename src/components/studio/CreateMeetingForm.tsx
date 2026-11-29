"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createGoogleMeetEventAction } from "@/lib/portal/google-calendar-actions";
import type { ActionState } from "@/lib/portal/types";
import { SubmitButton } from "@/components/studio/SubmitButton";
import { Alert, Field } from "@/components/studio/ui";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

function defaultDate() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function defaultStartTime() {
  const now = new Date();
  now.setMinutes(0, 0, 0);
  now.setHours(now.getHours() + 1);
  return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
}

function defaultEndTime() {
  const now = new Date();
  now.setMinutes(0, 0, 0);
  now.setHours(now.getHours() + 2);
  return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
}

export function CreateMeetingForm({
  onSuccess,
}: {
  onSuccess?: () => void;
}) {
  const router = useRouter();
  const [state, formAction] = useActionState(
    createGoogleMeetEventAction as (
      prev: ActionState,
      formData: FormData,
    ) => Promise<ActionState>,
    null,
  );

  useEffect(() => {
    if (!state?.notice) return;
    toast.success(state.notice);
    onSuccess?.();
    router.refresh();
  }, [state?.notice, onSuccess, router]);

  return (
    <form action={formAction} className="mt-2 grid gap-5 sm:grid-cols-2">
      {state?.error ? (
        <div className="sm:col-span-2">
          <Alert tone="error">{state.error}</Alert>
        </div>
      ) : null}

      <input
        type="hidden"
        name="time_zone"
        value={Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"}
      />

      <Field label="Title" className="sm:col-span-2">
        <Input name="title" required maxLength={200} placeholder="Client kickoff" />
      </Field>

      <Field label="Date">
        <Input name="date" type="date" required defaultValue={defaultDate()} />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Starts">
          <Input name="start_time" type="time" required defaultValue={defaultStartTime()} />
        </Field>
        <Field label="Ends">
          <Input name="end_time" type="time" required defaultValue={defaultEndTime()} />
        </Field>
      </div>

      <Field label="Guests" className="sm:col-span-2">
        <Textarea
          name="guests"
          rows={3}
          placeholder="one@email.com, two@email.com"
          className="font-mono text-sm"
        />
        <p className="mt-1.5 text-xs text-muted-foreground">
          Comma or line-separated emails. Guests get a calendar invite.
        </p>
      </Field>

      <Field label="Notes" className="sm:col-span-2">
        <Textarea name="description" rows={3} placeholder="Agenda or context (optional)" />
      </Field>

      <label className="sm:col-span-2 flex items-start gap-3 rounded-md border border-border px-3 py-3 text-sm">
        <input
          type="checkbox"
          name="with_meet"
          value="on"
          defaultChecked
          className="mt-0.5 size-4 rounded border-input"
        />
        <span>
          <span className="font-medium text-foreground">Add Google Meet</span>
          <span className="mt-0.5 block text-muted-foreground">
            Creates a video link and includes it on the invite.
          </span>
        </span>
      </label>
      <div className="sm:col-span-2 flex justify-end">
        <SubmitButton pendingLabel="Creating…">Create meeting</SubmitButton>
      </div>
    </form>
  );
}
