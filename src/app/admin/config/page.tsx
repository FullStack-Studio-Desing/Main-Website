import type { Metadata } from "next";
import { Blocked, PreviewNote } from "@/components/studio/Blocked";
import {
  GoogleCalendarConnectCard,
  type GoogleCalendarConnectState,
} from "@/components/studio/GoogleCalendarConnectCard";
import { GoogleInsightsConnectCard } from "@/components/studio/GoogleInsightsConnectCard";
import { getInsightsConnection, isGoogleAdsConfigured, type InsightsConnection } from "@/server/google/insights";
import { getMetaConnection, isMetaAdsConfigured, type MetaConnection } from "@/server/insights/meta";
import { MetaAdsTokenCard } from "@/components/studio/MetaAdsTokenCard";
import { ThemeToggleSwitch } from "@/components/studio/ThemeToggle";
import { PageIntro, SectionCard } from "@/components/studio/ui";
import { Badge } from "@/components/ui/badge";
import { showPreview } from "@/lib/portal/sample";
import { requireAdmin } from "@/lib/portal/session";
import {
  liveIntegrations,
  loadCalendarConnectState,
  previewIntegrations,
  type IntegrationStatus,
} from "@/lib/portal/config-status";

export const metadata: Metadata = {
  title: "Config · FullStack Studio",
};

type PageProps = {
  searchParams?: Promise<{
    calendar?: string;
    insights?: string;
    reason?: string;
  }>;
};

export default async function AdminConfigPage({ searchParams }: PageProps) {
  const session = await requireAdmin();
  const params = searchParams ? await searchParams : {};
  const calendarNotice =
    params.calendar === "connected"
      ? "connected"
      : params.calendar === "error"
        ? `error:${params.reason || "unknown"}`
        : null;
  const insightsNotice =
    params.insights === "connected" ? "connected" : params.insights === "error" ? `error:${params.reason || "unknown"}` : null;

  if (session.kind !== "ready") {
    if (session.kind === "unconfigured" && showPreview()) {
      return (
        <>
          <Blocked session={session} />
          <PreviewNote />
          <div className="mt-12">
            <ConfigBody
              calendar={{ status: "not_configured" }}
              integrations={previewIntegrations()}
            />
          </div>
        </>
      );
    }
    return <Blocked session={session} />;
  }

  const [calendar, insights, meta, metaReady] = await Promise.all([
    loadCalendarConnectState(session.userId),
    getInsightsConnection().catch((): InsightsConnection => ({ status: "not_connected" })),
    getMetaConnection().catch((): MetaConnection => ({ status: "not_connected" })),
    isMetaAdsConfigured().catch(() => false),
  ]);

  return (
    <ConfigBody
      calendar={calendar}
      calendarNotice={calendarNotice}
      insights={insights}
      insightsNotice={insightsNotice}
      meta={meta}
      metaReady={metaReady}
      integrations={liveIntegrations()}
    />
  );
}

function ConfigBody({
  calendar,
  calendarNotice,
  insights,
  insightsNotice,
  meta,
  metaReady = false,
  integrations,
}: {
  calendar: GoogleCalendarConnectState;
  calendarNotice?: string | null;
  insights?: InsightsConnection;
  insightsNotice?: string | null;
  meta?: MetaConnection;
  metaReady?: boolean;
  integrations: IntegrationStatus[];
}) {
  return (
    <>
      <PageIntro
        eyebrow="CRM"
        title="Config"
        lede="Appearance, Google Calendar, Google Insights, and the status of server integrations."
      />

      <div className="mt-8 grid gap-6">
        <SectionCard title="Appearance" description="Theme for the admin and client portal.">
          <ThemeToggleSwitch />
        </SectionCard>

        <GoogleCalendarConnectCard state={calendar} notice={calendarNotice} />

        {insights ? (
          <GoogleInsightsConnectCard
            state={insights}
            notice={insightsNotice}
            adsReady={isGoogleAdsConfigured()}
            metaReady={metaReady}
          />
        ) : null}

        {meta ? <MetaAdsTokenCard state={meta} /> : null}

        <SectionCard
          title="Integrations"
          description="Secrets live in server env (.env.local / Vercel). This page only shows whether each one is wired."
        >
          <ul className="divide-y divide-border">
            {integrations.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-start justify-between gap-3 py-4 first:pt-0 last:pb-0"
              >
                <div className="min-w-0 space-y-1">
                  <p className="text-sm font-medium text-foreground">{item.label}</p>
                  <p className="text-sm text-muted-foreground">{item.description}</p>
                  {item.hint ? (
                    <p className="font-mono text-[12px] text-muted-foreground">{item.hint}</p>
                  ) : null}
                </div>
                <Badge variant={item.ready ? "default" : "outline"}>
                  {item.ready ? "Ready" : "Not set"}
                </Badge>
              </li>
            ))}
          </ul>
        </SectionCard>
      </div>
    </>
  );
}
