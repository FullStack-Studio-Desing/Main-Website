"use client";

import { Loader2, Pause, Play } from "lucide-react";
import { useEffect, useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { startTicketTimer, stopTicketTimer } from "@/lib/portal/ticket-actions";
import { formatDuration, formatTimerClock, sessionDurationSeconds } from "@/lib/portal/format";
import type { TicketTimeSession } from "@/lib/portal/types";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

function formatSessionRange(startedAt: string, stoppedAt: string | null) {
  const start = new Date(startedAt);
  const end = stoppedAt ? new Date(stoppedAt) : null;
  const opts: Intl.DateTimeFormatOptions = {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  };
  const startLabel = new Intl.DateTimeFormat("en-US", opts).format(start);
  if (!end) return `${startLabel} · running`;
  const sameDay = start.toDateString() === end.toDateString();
  const endLabel = new Intl.DateTimeFormat("en-US", sameDay ? { hour: "numeric", minute: "2-digit" } : opts).format(
    end,
  );
  return `${startLabel} – ${endLabel}`;
}

export function TicketTimeTracker({
  ticketNumber,
  sessions,
  totalSeconds,
  onUpdated,
  className,
}: {
  ticketNumber: string;
  sessions: TicketTimeSession[];
  totalSeconds: number;
  onUpdated?: () => void;
  className?: string;
}) {
  const [pending, startTransition] = useTransition();
  const [now, setNow] = useState(() => Date.now());

  const running = useMemo(
    () => sessions.find((session) => !session.stopped_at) ?? null,
    [sessions],
  );

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const liveTotal = useMemo(() => {
    if (!running) return totalSeconds;
    const closed = sessions
      .filter((session) => session.stopped_at)
      .reduce((sum, session) => sum + sessionDurationSeconds(session), 0);
    return closed + sessionDurationSeconds(running, now);
  }, [sessions, totalSeconds, running, now]);

  const liveRunning = running ? sessionDurationSeconds(running, now) : 0;

  function run(action: "start" | "stop") {
    startTransition(() => {
      void (action === "start" ? startTicketTimer : stopTicketTimer)(ticketNumber).then((result) => {
        if (result?.error) toast.error(result.error);
        else if (result?.notice) toast.success(result.notice);
        onUpdated?.();
      });
    });
  }

  return (
    <div className={cn("space-y-3", className)}>
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-medium">Time tracking</h2>
          <p className="font-mono text-lg tabular-nums tracking-tight">
            {formatTimerClock(liveTotal)}
            <span className="ml-2 text-xs font-sans font-normal text-muted-foreground">total</span>
          </p>
        </div>
        {running ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={pending}
            onClick={() => run("stop")}
            className="gap-1.5"
          >
            {pending ? <Loader2 className="size-3.5 animate-spin" /> : <Pause className="size-3.5" />}
            Stop
          </Button>
        ) : (
          <Button
            type="button"
            size="sm"
            disabled={pending}
            onClick={() => run("start")}
            className="gap-1.5"
          >
            {pending ? <Loader2 className="size-3.5 animate-spin" /> : <Play className="size-3.5" />}
            Start
          </Button>
        )}
      </div>

      {running ? (
        <p className="rounded-md border border-emerald-200/80 bg-emerald-50/80 px-3 py-2 text-xs text-emerald-900">
          Session running · <span className="font-mono tabular-nums">{formatTimerClock(liveRunning)}</span>
        </p>
      ) : null}

      {sessions.length === 0 ? (
        <p className="text-sm text-muted-foreground">No sessions yet. Start the timer when you begin work.</p>
      ) : (
        <ul className="max-h-48 space-y-2 overflow-y-auto text-sm">
          {sessions.map((session) => {
            const seconds = sessionDurationSeconds(session, now);
            return (
              <li
                key={session.id}
                className={cn(
                  "flex items-start justify-between gap-3 rounded-md border px-3 py-2",
                  !session.stopped_at && "border-emerald-200/80 bg-emerald-50/40",
                )}
              >
                <div className="min-w-0">
                  <p className="truncate text-xs text-muted-foreground">
                    {formatSessionRange(session.started_at, session.stopped_at)}
                  </p>
                  {session.user_name ? (
                    <p className="truncate text-xs text-muted-foreground">{session.user_name}</p>
                  ) : null}
                </div>
                <span className="shrink-0 font-mono text-xs tabular-nums">{formatDuration(seconds)}</span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
