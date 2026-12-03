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
  getGoogleCalendarConnection,
  isGoogleCalendarConfigured,
  listUpcomingGoogleEvents,
} from "@/server/google/calendar";
import { isR2TicketsConfigured } from "@/server/storage/r2";
import { hasServiceRole } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";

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

type IntegrationStatus = {
  id: string;
  label: string;
  description: string;
  hint?: string;
  ready: boolean;
};

function liveIntegrations(): IntegrationStatus[] {
  const mpReady = Boolean(
    process.env.MP_ACCESS_TOKEN?.trim() && process.env.MP_PUBLIC_KEY?.trim(),
  );
  const resendReady = Boolean(process.env.RESEND_API_KEY?.trim());
  const googleReady = isGoogleCalendarConfigured();
  const r2Ready = isR2TicketsConfigured();
  const supabaseReady = isSupabaseConfigured() && hasServiceRole();

  return [
    {
      id: "supabase",
      label: "Supabase",
      description: "Auth, CRM data, and service-role token storage.",
      hint: "NEXT_PUBLIC_SUPABASE_URL · SUPABASE_SERVICE_ROLE_KEY",
      ready: supabaseReady,
    },
    {
      id: "google",
      label: "Google Calendar OAuth",
      description: "Client credentials used when an admin connects their calendar.",
      hint: "GOOGLE_CLIENT_ID · GOOGLE_CLIENT_SECRET",
      ready: googleReady,
    },
    {
      id: "mercadopago",
      label: "Mercado Pago",
      description: "Invoice charges, saved cards, and webhooks.",
      hint: "MP_ACCESS_TOKEN · MP_PUBLIC_KEY",
      ready: mpReady,
    },
    {
      id: "resend",
      label: "Resend",
      description: "Invoice and ticket email delivery.",
      hint: "RESEND_API_KEY",
      ready: resendReady,
    },
    {
      id: "r2",
      label: "Cloudflare R2",
      description: "Ticket attachments and project contract PDFs.",
      hint: "R2_ACCOUNT_ID · R2_ACCESS_KEY_ID · R2_TICKETS_BUCKET",
      ready: r2Ready,
    },
  ];
}

function previewIntegrations(): IntegrationStatus[] {
  return liveIntegrations().map((item) => ({ ...item, ready: false }));
}

async function loadCalendarConnectState(userId: string): Promise<GoogleCalendarConnectState> {
  if (!isGoogleCalendarConfigured()) return { status: "not_configured" };
  if (!hasServiceRole()) {
    return {
      status: "error",
      message: "SUPABASE_SERVICE_ROLE_KEY is required to store the connection.",
    };
  }
  try {
    const probe = await listUpcomingGoogleEvents(userId, { days: 1, max: 1 });
    if (!probe.ok) {
      if (probe.reason === "not_connected") return { status: "not_connected" };
      if (probe.reason === "not_configured") return { status: "not_configured" };
      if (probe.reason === "schema") return { status: "schema" };
      return { status: "error", message: probe.message };
    }
    const connection = await getGoogleCalendarConnection(userId);
    return {
      status: "connected",
      googleEmail: probe.connection.googleEmail,
      connectedAt: connection?.connectedAt ?? null,
    };
  } catch (error) {
    console.error("[admin/config] calendar status failed", error);
    return { status: "error", message: "Could not load Google Calendar status." };
  }
}
