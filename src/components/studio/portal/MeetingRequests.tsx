"use client";

import { useActionState, useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CalendarPlus, Clock, Plus, Trash2, Video, X } from "lucide-react";
import { cancelMeetingRequest, requestMeeting } from "@/lib/portal/meeting-actions";
import type { MeetingRequestRecord, MeetingRequestStatus } from "@/lib/portal/types";
import { Alert, Field } from "@/components/studio/ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const MAX_SLOTS = 5;

/** `YYYY-MM-DDTHH:mm` in the browser's local time, for datetime-local inputs. */
function localInputValue(date: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function formatSlot(iso: string, timeZone?: string | null) {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    ...(timeZone ? { timeZone } : {}),
    timeZoneName: "short",
  }).format(new Date(iso));
}

export function RequestMeetingDialog() {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(requestMeeting, null);
  const [slots, setSlots] = useState<string[]>([""]);
  const router = useRouter();
  const timeZone = useMemo(() => Intl.DateTimeFormat().resolvedOptions().timeZone, []);
  const minValue = useMemo(() => localInputValue(new Date(Date.now() + 60 * 60 * 1000)), []);

  // The overview's "Strategy call" card links here with #request.
  useEffect(() => {
    if (window.location.hash === "#request") setOpen(true);
  }, []);

  useEffect(() => {
    if (!state?.notice) return;
    toast.success(state.notice);
    setOpen(false);
    setSlots([""]);
    router.refresh();
  }, [state, router]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <CalendarPlus />
          Request a meeting
        </Button>
      </DialogTrigger>
      <DialogContent className="studio-app max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Request a meeting</DialogTitle>
          <DialogDescription>
            Tell us what it&apos;s about and suggest a few times. The studio confirms one and you
            get a Google Meet invite.
          </DialogDescription>
        </DialogHeader>
        <form action={action} className="space-y-4">
          {state?.error ? <Alert tone="error">{state.error}</Alert> : null}
          <input type="hidden" name="time_zone" value={timeZone} />
          <Field label="Title">
            <Input name="title" required minLength={3} maxLength={140} placeholder="e.g. Review the new homepage" />
          </Field>
          <Field label="Description" hint="Optional. Agenda, links, anything we should prepare.">
            <Textarea name="description" rows={3} maxLength={4000} />
          </Field>
          <Field label="Length">
            <NativeSelect name="duration_minutes" defaultValue="30">
              <option value="15">15 minutes</option>
              <option value="30">30 minutes</option>
              <option value="45">45 minutes</option>
              <option value="60">1 hour</option>
              <option value="90">1.5 hours</option>
            </NativeSelect>
          </Field>
          <Field label="Times that work for you" hint={`Your time zone: ${timeZone.replace(/_/g, " ")}. Add up to ${MAX_SLOTS}.`}>
            <div className="space-y-2">
              {slots.map((value, index) => (
                <div key={index} className="flex items-center gap-2">
                  <Input
                    type="datetime-local"
                    required={index === 0}
                    min={minValue}
                    value={value}
                    onChange={(event) =>
                      setSlots((rows) => rows.map((row, i) => (i === index ? event.target.value : row)))
                    }
                    aria-label={`Time option ${index + 1}`}
                  />
                  {/* Send an absolute ISO time so the server never guesses the client's zone. */}
                  {value ? <input type="hidden" name="slot" value={new Date(value).toISOString()} /> : null}
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="shrink-0 text-muted-foreground"
                    disabled={slots.length === 1}
                    onClick={() => setSlots((rows) => rows.filter((_, i) => i !== index))}
                    aria-label={`Remove time option ${index + 1}`}
                  >
                    <Trash2 />
                  </Button>
                </div>
              ))}
              {slots.length < MAX_SLOTS ? (
                <Button type="button" variant="outline" size="sm" onClick={() => setSlots((rows) => [...rows, ""])}>
                  <Plus />
                  Add another time
                </Button>
              ) : null}
            </div>
          </Field>
          <div className="flex justify-end">
            <Button type="submit" disabled={pending}>
              {pending ? "Sending…" : "Send request"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const statusStyle: Record<MeetingRequestStatus, { label: string; className: string }> = {
  pending: {
    label: "Waiting for the studio",
    className: "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  },
  approved: {
    label: "Confirmed",
    className: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  },
  declined: {
    label: "Declined",
    className: "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300",
  },
  cancelled: {
    label: "Cancelled",
    className: "border-slate-400/30 bg-slate-500/10 text-slate-600 dark:text-slate-300",
  },
};

export function MeetingRequestList({ requests }: { requests: MeetingRequestRecord[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <ul className="divide-y divide-border">
      {requests.map((request) => {
        const style = statusStyle[request.status];
        return (
          <li key={request.id} className="flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-medium text-foreground">{request.title}</p>
                <Badge variant="outline" className={style.className}>
                  {style.label}
                </Badge>
                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <Clock className="size-3.5" />
                  {request.duration_minutes} min
                </span>
              </div>
              {request.status === "approved" && request.approved_start ? (
                <p className="text-sm font-medium text-emerald-700 dark:text-emerald-300">
                  {formatSlot(request.approved_start, request.time_zone)}
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">
                  {request.slots.map((slot) => formatSlot(slot.start, request.time_zone)).join(" · ")}
                </p>
              )}
              {request.status === "declined" && request.decline_reason ? (
                <p className={cn("text-sm text-muted-foreground")}>“{request.decline_reason}”</p>
              ) : null}
            </div>
            <div className="flex shrink-0 gap-2">
              {request.status === "approved" && request.meet_link ? (
                <Button asChild size="sm" variant="outline">
                  <a href={request.meet_link} target="_blank" rel="noopener noreferrer">
                    <Video />
                    Join
                  </a>
                </Button>
              ) : null}
              {request.status === "pending" ? (
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={pending}
                  onClick={() =>
                    startTransition(async () => {
                      const result = await cancelMeetingRequest(request.id);
                      if (result?.error) toast.error(result.error);
                      else toast.success(result?.notice ?? "Cancelled");
                      router.refresh();
                    })
                  }
                >
                  <X />
                  Cancel
                </Button>
              ) : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
