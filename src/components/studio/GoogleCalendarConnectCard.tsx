"use client";

import { useEffect, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CalendarDays, ExternalLink, Unplug } from "lucide-react";
import { disconnectGoogleCalendarAction } from "@/lib/portal/google-calendar-actions";
import { EmptyState, SectionCard } from "@/components/studio/ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export type GoogleCalendarConnectState =
  | {
      status: "connected";
      googleEmail: string;
      connectedAt: string | null;
    }
  | { status: "not_connected" }
  | { status: "not_configured" }
  | { status: "schema" }
  | { status: "error"; message?: string };

export function GoogleCalendarConnectCard({
  state,
  notice,
}: {
  state: GoogleCalendarConnectState;
  notice?: string | null;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (!notice) return;
    if (notice === "connected") toast.success("Google Calendar connected");
    else if (notice.startsWith("error:")) {
      toast.error(calendarErrorMessage(notice.slice("error:".length)));
    }
    router.replace("/admin/config", { scroll: false });
  }, [notice, router]);

  if (state.status === "not_configured") {
    return (
      <SectionCard title="Google Calendar" description="Schedule meetings and show your agenda on the dashboard.">
        <p className="text-sm text-muted-foreground">
          Add <code className="font-mono text-[13px]">GOOGLE_CLIENT_ID</code> and{" "}
          <code className="font-mono text-[13px]">GOOGLE_CLIENT_SECRET</code> to the server
          env, then refresh. See{" "}
          <code className="font-mono text-[13px]">docs/google-calendar.md</code>.
        </p>
        <Badge variant="outline" className="mt-4">
          Not configured
        </Badge>
      </SectionCard>
    );
  }

  if (state.status === "schema") {
    return (
      <SectionCard title="Google Calendar" description="Schedule meetings and show your agenda on the dashboard.">
        <p className="text-sm text-muted-foreground">
          Run{" "}
          <code className="font-mono text-[13px]">
            supabase/migrations/20261129150000_admin_google_calendar.sql
          </code>
          , then refresh this page.
        </p>
      </SectionCard>
    );
  }

  if (state.status === "error") {
    return (
      <SectionCard
        title="Google Calendar"
        description="Could not load the connection."
        action={
          <Button asChild size="sm">
            <Link href="/api/google/calendar/connect">Reconnect</Link>
          </Button>
        }
      >
        <p className="text-sm text-muted-foreground">
          {state.message ?? "Something went wrong talking to Google."}
        </p>
      </SectionCard>
    );
  }

  if (state.status === "not_connected") {
    return (
      <SectionCard
        title="Google Calendar"
        description="Connect once to create Meet calls, invite guests, and show your agenda on the dashboard."
        action={
          <Button asChild size="sm">
            <Link href="/api/google/calendar/connect">Connect</Link>
          </Button>
        }
      >
        <EmptyState
          icon={<CalendarDays />}
          title="Not connected"
          description="We request calendar event access so you can create meetings and RSVP from the CRM."
          action={
            <Button asChild>
              <Link href="/api/google/calendar/connect">Connect Google Calendar</Link>
            </Button>
          }
        />
      </SectionCard>
    );
  }

  return (
    <SectionCard
      title="Google Calendar"
      description="Connected for this admin account."
      action={
        <div className="flex flex-wrap items-center gap-1">
          <Button asChild variant="ghost" size="sm">
            <a href="https://calendar.google.com" target="_blank" rel="noreferrer">
              Open Google
              <ExternalLink className="size-3.5" />
            </a>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                const result = await disconnectGoogleCalendarAction();
                if (result?.error) {
                  toast.error(result.error);
                  return;
                }
                toast.success(result?.notice ?? "Disconnected");
                router.refresh();
              })
            }
          >
            <Unplug className="size-3.5" />
            {pending ? "Disconnecting…" : "Disconnect"}
          </Button>
        </div>
      }
    >
      <div className="flex flex-wrap items-center gap-3">
        <Badge>Connected</Badge>
        <p className="text-sm text-foreground">{state.googleEmail}</p>
      </div>
      {state.connectedAt ? (
        <p className="mt-2 text-xs text-muted-foreground">
          Connected {new Date(state.connectedAt).toLocaleString()}
        </p>
      ) : null}
      <p className="mt-4 text-sm text-muted-foreground">
        Create Meet meetings from the{" "}
        <Link href="/admin" className="underline underline-offset-2">
          dashboard calendar
        </Link>
        .
      </p>
    </SectionCard>
  );
}

function calendarErrorMessage(reason: string) {
  switch (reason) {
    case "not_configured":
      return "Google Calendar is not configured on the server.";
    case "service_role":
      return "SUPABASE_SERVICE_ROLE_KEY is required to store the connection.";
    case "denied":
      return "Google Calendar access was denied.";
    case "invalid_state":
      return "The Google sign-in expired. Try connecting again.";
    case "exchange_failed":
      return "Could not finish connecting to Google. Try again.";
    default:
      return "Could not connect Google Calendar.";
  }
}
