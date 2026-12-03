"use client";

import { useEffect, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ChartLine, Unplug } from "lucide-react";
import { disconnectGoogleInsightsAction } from "@/lib/portal/insights-actions";
import { EmptyState, SectionCard } from "@/components/studio/ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { InsightsConnection } from "@/server/google/insights";

const errorCopy: Record<string, string> = {
  denied: "Google access was declined.",
  invalid_state: "The sign-in expired. Try again.",
  exchange_failed: "Google did not finish the connection. Try again.",
  not_configured: "Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to the server env.",
};

const TITLE = "Google Insights";
const DESCRIPTION = "Read-only Analytics, Search Console, and Ads access for client dashboards.";

/** Settings card: connect the studio Google account that can read every client's properties. */
export function GoogleInsightsConnectCard({
  state,
  notice,
  adsReady,
  metaReady,
}: {
  state: InsightsConnection;
  notice?: string | null;
  adsReady: boolean;
  metaReady: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (!notice) return;
    if (notice === "connected") toast.success("Google Insights connected");
    else if (notice.startsWith("error:")) toast.error(errorCopy[notice.slice(6)] ?? "Could not connect Google.");
    router.replace("/admin/config", { scroll: false });
  }, [notice, router]);

  const extras = (
    <div className="mt-4 flex flex-wrap gap-2">
      <Badge variant={adsReady ? "secondary" : "outline"}>Google Ads {adsReady ? "ready" : "needs developer token"}</Badge>
      <Badge variant={metaReady ? "secondary" : "outline"}>Meta ads {metaReady ? "ready" : "needs META_ACCESS_TOKEN"}</Badge>
    </div>
  );

  if (state.status === "not_configured") {
    return (
      <SectionCard title={TITLE} description={DESCRIPTION}>
        <p className="text-sm text-muted-foreground">{errorCopy.not_configured}</p>
      </SectionCard>
    );
  }
  if (state.status === "schema") {
    return (
      <SectionCard title={TITLE} description={DESCRIPTION}>
        <p className="text-sm text-muted-foreground">
          Run <code className="font-mono text-[13px]">supabase/migrations/20261203170000_client_insights.sql</code>, then refresh.
        </p>
      </SectionCard>
    );
  }
  if (state.status === "not_connected") {
    return (
      <SectionCard
        title={TITLE}
        description={DESCRIPTION}
        action={
          <Button asChild size="sm">
            <Link href="/api/google/insights/connect">Connect</Link>
          </Button>
        }
      >
        <EmptyState
          icon={<ChartLine />}
          title="Not connected"
          description="Sign in with the studio Google account that has access to your clients' GA4 and Search Console. Then pick each client's sources on their Insights tab."
          action={
            <Button asChild>
              <Link href="/api/google/insights/connect">Connect Google</Link>
            </Button>
          }
        />
        {extras}
      </SectionCard>
    );
  }

  return (
    <SectionCard
      title={TITLE}
      description="Connected. Client numbers sync nightly at 05:00 UTC."
      action={
        <Button
          variant="outline"
          size="sm"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const result = await disconnectGoogleInsightsAction();
              if (result?.error) toast.error(result.error);
              else toast.success("Google Insights disconnected");
              router.refresh();
            })
          }
        >
          <Unplug />
          Disconnect
        </Button>
      }
    >
      <p className="text-sm">
        Signed in as <span className="font-medium">{state.googleEmail}</span>
      </p>
      <p className="mt-1 text-xs text-muted-foreground">Since {new Date(state.connectedAt).toLocaleDateString("en-US", { dateStyle: "medium" })}</p>
      {extras}
    </SectionCard>
  );
}
