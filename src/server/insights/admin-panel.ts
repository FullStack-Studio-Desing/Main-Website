import "server-only";
import type { InsightsPanelData } from "@/components/studio/project/ProjectDataSources";
import { hasServiceRole } from "@/lib/supabase/admin";
import {
  getInsightsConnection,
  isGoogleAdsConfigured,
  listGa4Properties,
  listSearchConsoleSites,
} from "@/server/google/insights";
import { isMetaAdsConfigured } from "@/server/insights/meta";
import { loadProjectInsights, loadProjectIntegrations } from "@/server/insights/sync";

/** Everything the admin needs for one project's numbers and data sources. */
export async function loadInsightsPanel(projectId: string): Promise<InsightsPanelData> {
  const base: InsightsPanelData = {
    googleConnected: false,
    adsReady: isGoogleAdsConfigured(),
    metaReady: false,
    ga4Options: null,
    gscOptions: null,
    optionsError: null,
    integrations: null,
    snapshot: null,
    schemaMissing: false,
  };
  if (!hasServiceRole()) return base;
  base.metaReady = await isMetaAdsConfigured();
  const connection = await getInsightsConnection();
  if (connection.status === "schema") return { ...base, schemaMissing: true };

  const [integrations, snapshot] = await Promise.all([
    loadProjectIntegrations(projectId).catch(() => null),
    loadProjectInsights(projectId),
  ]);
  const panel: InsightsPanelData = {
    ...base,
    googleConnected: connection.status === "connected",
    // The token itself stays on the server; the form only learns that one is saved.
    integrations: integrations
      ? {
          ga4_property_id: integrations.ga4_property_id,
          gsc_site_url: integrations.gsc_site_url,
          google_ads_customer_id: integrations.google_ads_customer_id,
          meta_ad_account_id: integrations.meta_ad_account_id,
          meta_token_last4: integrations.meta_access_token ? integrations.meta_access_token.slice(-4) : null,
        }
      : null,
    snapshot: snapshot as InsightsPanelData["snapshot"],
  };
  if (connection.status !== "connected") return panel;

  // Pickers: a failure here falls back to typing the IDs in.
  const [ga4, gsc] = await Promise.allSettled([listGa4Properties(), listSearchConsoleSites()]);
  const failures = [ga4, gsc]
    .filter((result): result is PromiseRejectedResult => result.status === "rejected")
    .map((result) => (result.reason as Error).message);
  return {
    ...panel,
    ga4Options: ga4.status === "fulfilled" ? ga4.value : null,
    gscOptions: gsc.status === "fulfilled" ? gsc.value : null,
    optionsError: failures.length ? `Could not list Google properties: ${failures.join(" · ")}` : null,
  };
}
