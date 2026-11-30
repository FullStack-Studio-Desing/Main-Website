"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CalendarCheck, CalendarX, Clock } from "lucide-react";
import { approveMeetingRequest, declineMeetingRequest } from "@/lib/portal/meeting-actions";
import type { MeetingRequestRecord } from "@/lib/portal/types";
import { formatSlot } from "@/components/studio/portal/MeetingRequests";
import { SectionCard } from "@/components/studio/ui";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

/** Admin dashboard: pending client meeting requests to approve or decline. */
export function MeetingRequestsCard({ requests }: { requests: MeetingRequestRecord[] }) {
  if (requests.length === 0) return null;
  return (
    <SectionCard
      id="meeting-requests"
      title="Meeting requests"
      description="Clients asked for these. Approving one sends the Google Meet invite from your calendar."
      contentClassName="px-0 pb-2"
    >
      <ul className="divide-y divide-border">
        {requests.map((request) => (
          <RequestRow key={request.id} request={request} />
        ))}
      </ul>
    </SectionCard>
  );
}

function RequestRow({ request }: { request: MeetingRequestRecord }) {
  const router = useRouter();
  const [slot, setSlot] = useState(request.slots[0]?.start ?? "");
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState("");
  const [pending, startTransition] = useTransition();
  const now = Date.now();

  function run(task: () => Promise<{ error?: string; notice?: string } | null>) {
    startTransition(async () => {
      const result = await task();
      if (result?.error) {
        toast.error(result.error);
        return;
      }
      toast.success(result?.notice ?? "Done");
      router.refresh();
    });
  }

  return (
    <li className="space-y-3 px-6 py-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-medium text-foreground">{request.title}</p>
          <p className="text-xs text-muted-foreground">
            {request.company_name} · {request.requester_name || request.requester_email} ·{" "}
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3" />
              {request.duration_minutes} min
            </span>
          </p>
        </div>
        <span className="text-xs text-muted-foreground">
          Client time zone: {(request.time_zone ?? "unknown").replace(/_/g, " ")}
        </span>
      </div>
      {request.description ? (
        <p className="whitespace-pre-line text-sm text-muted-foreground">{request.description}</p>
      ) : null}

      <fieldset className="flex flex-wrap gap-2" disabled={pending}>
        <legend className="sr-only">Pick a time</legend>
        {request.slots.map((option) => {
          const past = Date.parse(option.start) < now;
          const selected = slot === option.start;
          return (
            <label
              key={option.start}
              className={cn(
                "cursor-pointer rounded-md border px-3 py-1.5 text-sm transition-colors",
                selected
                  ? "border-emerald-500 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200"
                  : "border-border hover:bg-muted/50",
                past && "cursor-not-allowed opacity-50 line-through",
              )}
            >
              <input
                type="radio"
                name={`slot-${request.id}`}
                value={option.start}
                checked={selected}
                disabled={past}
                onChange={() => setSlot(option.start)}
                className="sr-only"
              />
              {formatSlot(option.start, request.time_zone)}
            </label>
          );
        })}
      </fieldset>

      {declining ? (
        <div className="space-y-2">
          <Textarea
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            rows={2}
            maxLength={1000}
            placeholder="Optional note for the client, e.g. suggest other times"
          />
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="destructive"
              disabled={pending}
              onClick={() => run(() => declineMeetingRequest(request.id, reason))}
            >
              <CalendarX />
              Decline request
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setDeclining(false)}>
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            disabled={pending || !slot || Date.parse(slot) < now}
            onClick={() => run(() => approveMeetingRequest(request.id, slot))}
          >
            <CalendarCheck />
            {pending ? "Creating invite…" : "Approve this time"}
          </Button>
          <Button size="sm" variant="outline" disabled={pending} onClick={() => setDeclining(true)}>
            <CalendarX />
            Decline
          </Button>
        </div>
      )}
    </li>
  );
}
