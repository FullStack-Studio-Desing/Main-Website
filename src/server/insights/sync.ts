import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  fetchGa4Traffic,
  fetchGoogleAds,
  fetchSearchConsole,
  getInsightsConnection,
  percentChange,
} from "@/server/google/insights";
import { fetchMetaAds } from "@/server/insights/meta";

export type ClientIntegrations = {
  client_id: string;
  ga4_property_id: string | null;
  gsc_site_url: string | null;
  google_ads_customer_id: string | null;
  meta_ad_account_id: string | null;
  /** The client's own Meta token; falls back to the studio token in Config. Server-only. */
  meta_access_token?: string | null;
};

/** Same shape as PortalInsights in the client app (src/lib/types.ts). */
export type InsightsSnapshot = {
  search?: Awaited<ReturnType<typeof fetchSearchConsole>>;
  traffic?: Awaited<ReturnType<typeof fetchGa4Traffic>>;
  ads?: {
    period: string;
    platform: string;
    spend: number;
    leads: number;
    costPerLead: number;
    leadsDelta: number;
    /** Weekly leads, oldest first. */
    trend: number[];
  };
};

export type SyncErrors = Partial<Record<"search" | "traffic" | "googleAds" | "metaAds", string>>;

type AdDay = { date: string; spend: number; leads: number };

/** Daily ad rows from all networks → last-30-day totals, change vs the 30 before, weekly leads. */
function summarizeAds(days: AdDay[], platforms: string[]): InsightsSnapshot["ads"] {
  const cutoff = new Date(Date.now() - 31 * 86_400_000).toISOString().slice(0, 10);
  const current = days.filter((day) => day.date >= cutoff);
  const previous = days.filter((day) => day.date < cutoff);
  const sum = (rows: AdDay[], key: "spend" | "leads") => rows.reduce((total, row) => total + row[key], 0);
  const spend = sum(current, "spend");
  const leads = Math.round(sum(current, "leads"));
  const byDate = new Map<string, number>();
  for (const day of current) byDate.set(day.date, (byDate.get(day.date) ?? 0) + day.leads);
  const weekly: number[] = [];
  for (let week = 4; week >= 0; week--) {
    let total = 0;
    for (let d = 0; d < 7; d++) {
      const date = new Date(Date.now() - (week * 7 + d + 1) * 86_400_000).toISOString().slice(0, 10);
      total += byDate.get(date) ?? 0;
    }
    weekly.push(Math.round(total));
  }
  return {
    period: "Last 30 days",
    platform: platforms.join(" · "),
    spend: Math.round(spend * 100) / 100,
    leads,
    costPerLead: leads ? Math.round((spend / leads) * 100) / 100 : 0,
    leadsDelta: percentChange(leads, Math.round(sum(previous, "leads"))),
    trend: weekly,
  };
}

/** Pulls every connected source for one client and stores the snapshot. One failing source doesn't block the rest. */
export async function syncClientInsights(integrations: ClientIntegrations) {
  const data: InsightsSnapshot = {};
  const errors: SyncErrors = {};
  const googleReady = (await getInsightsConnection()).status === "connected";
  const needsGoogle = integrations.ga4_property_id || integrations.gsc_site_url || integrations.google_ads_customer_id;
  if (needsGoogle && !googleReady) {
    errors.search = "Google Insights is not connected. Connect it in Settings.";
  }

  const tasks: Promise<void>[] = [];
  if (googleReady && integrations.gsc_site_url) {
    tasks.push(
      fetchSearchConsole(integrations.gsc_site_url)
        .then((search) => void (data.search = search))
        .catch((error: Error) => void (errors.search = error.message)),
    );
  }
  if (googleReady && integrations.ga4_property_id) {
    tasks.push(
      fetchGa4Traffic(integrations.ga4_property_id)
        .then((traffic) => void (data.traffic = traffic))
        .catch((error: Error) => void (errors.traffic = error.message)),
    );
  }
  const adDays: AdDay[] = [];
  const platforms: string[] = [];
  if (googleReady && integrations.google_ads_customer_id) {
    tasks.push(
      fetchGoogleAds(integrations.google_ads_customer_id)
        .then((days) => {
          adDays.push(...days);
          platforms.push("Google");
        })
        .catch((error: Error) => void (errors.googleAds = error.message)),
    );
  }
  if (integrations.meta_ad_account_id) {
    tasks.push(
      fetchMetaAds(integrations.meta_ad_account_id, integrations.meta_access_token)
        .then((days) => {
          adDays.push(...days);
          platforms.push("Meta");
        })
        .catch((error: Error) => void (errors.metaAds = error.message)),
    );
  }
  await Promise.all(tasks);
  if (platforms.length) data.ads = summarizeAds(adDays, platforms.sort());

  const saved = await createAdminClient()
    .from("client_insights")
    .upsert({ client_id: integrations.client_id, data, errors, synced_at: new Date().toISOString() }, { onConflict: "client_id" });
  if (saved.error) throw new Error(`Could not save insights: ${saved.error.message}`);
  return { data, errors };
}

const INTEGRATION_COLUMNS = "client_id, ga4_property_id, gsc_site_url, google_ads_customer_id, meta_ad_account_id";

/**
 * Reads client_integrations with the per-client Meta token when that column exists,
 * and without it before 20261203210000_client_meta_token.sql has been run.
 */
export async function selectIntegrations(clientId?: string): Promise<ClientIntegrations[]> {
  const db = createAdminClient();
  const run = (columns: string) => {
    const query = db.from("client_integrations").select(columns);
    return clientId ? query.eq("client_id", clientId) : query;
  };
  let res = await run(`${INTEGRATION_COLUMNS}, meta_access_token`);
  if (res.error?.code === "42703") res = await run(INTEGRATION_COLUMNS);
  if (res.error) throw Object.assign(new Error(res.error.message), { code: res.error.code });
  return (res.data ?? []) as unknown as ClientIntegrations[];
}

export async function loadClientIntegrations(clientId: string): Promise<ClientIntegrations | null> {
  return (await selectIntegrations(clientId))[0] ?? null;
}

/** Latest snapshot for the app; empty when nothing is connected. */
export async function loadClientInsights(clientId: string) {
  const res = await createAdminClient()
    .from("client_insights")
    .select("data, errors, synced_at")
    .eq("client_id", clientId)
    .maybeSingle();
  if (res.error) return null;
  return (res.data as { data: InsightsSnapshot; errors: SyncErrors; synced_at: string } | null) ?? null;
}

/** How old a snapshot can get before opening the app or the admin page refreshes it. */
export const INSIGHTS_STALE_MS = 30 * 60_000;

export function isInsightsStale(syncedAt: string | null | undefined) {
  return !syncedAt || Date.now() - new Date(syncedAt).getTime() > INSIGHTS_STALE_MS;
}

/**
 * Re-syncs one client when its snapshot is older than INSIGHTS_STALE_MS. Meant for `after()`,
 * so the page answers with the current snapshot and the next open shows the fresh one.
 */
export async function refreshClientInsightsIfStale(clientId: string) {
  const db = createAdminClient();
  const cutoff = new Date(Date.now() - INSIGHTS_STALE_MS).toISOString();
  // Claim the refresh by bumping synced_at, so several opens at once start a single sync.
  const claimed = await db
    .from("client_insights")
    .update({ synced_at: new Date().toISOString() })
    .eq("client_id", clientId)
    .lt("synced_at", cutoff)
    .select("client_id");
  if (claimed.error) return;
  if (!claimed.data?.length) {
    // Nothing claimed: either fresh, or no snapshot yet (then sync, if anything is connected).
    const existing = await db.from("client_insights").select("client_id").eq("client_id", clientId).maybeSingle();
    if (existing.error || existing.data) return;
  }
  const integrations = await loadClientIntegrations(clientId).catch(() => null);
  if (!integrations) return;
  if (!integrations.ga4_property_id && !integrations.gsc_site_url && !integrations.google_ads_customer_id && !integrations.meta_ad_account_id) return;
  await syncClientInsights(integrations).catch((error) => console.error("[insights] refresh failed", clientId, error));
}

/** Nightly: every client with at least one source connected. */
export async function syncAllClientInsights() {
  const rows = (await selectIntegrations()).filter(
    (row) => row.ga4_property_id || row.gsc_site_url || row.google_ads_customer_id || row.meta_ad_account_id,
  );
  let failed = 0;
  // Sequential keeps us well under Google's per-user rate limits.
  for (const row of rows) {
    try {
      const { errors } = await syncClientInsights(row);
      if (Object.keys(errors).length) failed++;
    } catch (error) {
      failed++;
      console.error("[insights] sync failed", row.client_id, error);
    }
  }
  return { clients: rows.length, withErrors: failed };
}
