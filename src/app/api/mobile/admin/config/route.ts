import { adminGate, json } from "@/lib/mobile/admin-http";
import { liveIntegrations, loadCalendarConnectState } from "@/lib/portal/config-status";
import { getInsightsConnection, isGoogleAdsConfigured, type InsightsConnection } from "@/server/google/insights";
import { getMetaConnection, isMetaAdsConfigured, type MetaConnection } from "@/server/insights/meta";

export const dynamic = "force-dynamic";

/**
 * GET /api/mobile/admin/config — the same sections as /admin/config: Google Calendar,
 * Google Insights, the studio Meta token, and which server integrations are wired.
 * OAuth connects need a browser, so the app opens the connect URLs in Safari.
 */
export async function GET() {
  const who = await adminGate();
  if (who instanceof Response) return who;
  const [calendar, insights, meta, metaReady] = await Promise.all([
    loadCalendarConnectState(who.userId),
    getInsightsConnection().catch((): InsightsConnection => ({ status: "not_connected" })),
    getMetaConnection().catch((): MetaConnection => ({ status: "not_connected" })),
    isMetaAdsConfigured().catch(() => false),
  ]);
  return json({
    calendar,
    insights,
    adsReady: isGoogleAdsConfigured(),
    meta,
    metaReady,
    integrations: liveIntegrations(),
    connectUrls: {
      calendar: "/api/google/calendar/connect",
      insights: "/api/google/insights/connect",
      config: "/admin/config",
    },
  });
}
