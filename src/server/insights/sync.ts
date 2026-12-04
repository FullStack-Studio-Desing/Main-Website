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

/** One project's data sources (a client can have several sites). */
export type ProjectIntegrations = {
  project_id: string;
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

/** Pulls every connected source for one project and stores the snapshot. One failing source doesn't block the rest. */
export async function syncProjectInsights(integrations: ProjectIntegrations) {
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
    .from("project_insights")
    .upsert(
      { project_id: integrations.project_id, client_id: integrations.client_id, data, errors, synced_at: new Date().toISOString() },
      { onConflict: "project_id" },
    );
  if (saved.error) throw new Error(`Could not save insights: ${saved.error.message}`);
  return { data, errors };
}

const INTEGRATION_COLUMNS =
  "project_id, client_id, ga4_property_id, gsc_site_url, google_ads_customer_id, meta_ad_account_id, meta_access_token";

const hasSource = (row: ProjectIntegrations) =>
  Boolean(row.ga4_property_id || row.gsc_site_url || row.google_ads_customer_id || row.meta_ad_account_id);

/** project_integrations rows: one project, one client's projects, or all. */
export async function selectIntegrations(filter: { projectId?: string; clientId?: string } = {}): Promise<ProjectIntegrations[]> {
  let query = createAdminClient().from("project_integrations").select(INTEGRATION_COLUMNS);
  if (filter.projectId) query = query.eq("project_id", filter.projectId);
  if (filter.clientId) query = query.eq("client_id", filter.clientId);
  const res = await query;
  if (res.error) throw Object.assign(new Error(res.error.message), { code: res.error.code });
  return (res.data ?? []) as unknown as ProjectIntegrations[];
}

export async function loadProjectIntegrations(projectId: string): Promise<ProjectIntegrations | null> {
  return (await selectIntegrations({ projectId }))[0] ?? null;
}

export type StoredInsights = { data: InsightsSnapshot; errors: SyncErrors; synced_at: string };

/** Latest snapshot for one project; null when it was never synced. */
export async function loadProjectInsights(projectId: string): Promise<StoredInsights | null> {
  const res = await createAdminClient()
    .from("project_insights")
    .select("data, errors, synced_at")
    .eq("project_id", projectId)
    .maybeSingle();
  if (res.error) return null;
  return (res.data as StoredInsights | null) ?? null;
}

export type ProjectInsightsItem = StoredInsights & { project_id: string; project_name: string };

/** Every project snapshot for a client, active projects first. */
export async function listClientProjectInsights(clientId: string): Promise<ProjectInsightsItem[]> {
  const res = await createAdminClient()
    .from("project_insights")
    .select("project_id, data, errors, synced_at, projects(name, status, created_at)")
    .eq("client_id", clientId);
  if (res.error) return [];
  type Row = StoredInsights & { project_id: string; projects: { name: string; status: string; created_at: string } | null };
  const rank = (status?: string) => (status === "active" || status === "planning" ? 0 : 1);
  return ((res.data ?? []) as unknown as Row[])
    .filter((row) => row.projects)
    .sort((a, b) => rank(a.projects?.status) - rank(b.projects?.status) || (a.projects!.created_at).localeCompare(b.projects!.created_at))
    .map(({ projects, ...row }) => ({ ...row, project_name: projects!.name }));
}

/**
 * The project a client-level request means (older app builds asked per client): the one
 * with data sources, else the first active project, else the oldest. Null with no projects.
 */
export async function mainProjectIdForClient(clientId: string): Promise<string | null> {
  const db = createAdminClient();
  const [withSources, projects] = await Promise.all([
    db.from("project_integrations").select("project_id").eq("client_id", clientId).limit(1),
    db.from("projects").select("id, status, created_at").eq("client_id", clientId).order("created_at"),
  ]);
  if (withSources.data?.[0]) return withSources.data[0].project_id as string;
  const rows = (projects.data ?? []) as { id: string; status: string }[];
  return (rows.find((row) => row.status === "active" || row.status === "planning") ?? rows[0])?.id ?? null;
}

/** How old a snapshot can get before opening the app or the admin page refreshes it. */
export const INSIGHTS_STALE_MS = 30 * 60_000;

export function isInsightsStale(syncedAt: string | null | undefined) {
  return !syncedAt || Date.now() - new Date(syncedAt).getTime() > INSIGHTS_STALE_MS;
}

/**
 * Re-syncs one project when its snapshot is older than INSIGHTS_STALE_MS. Meant for `after()`,
 * so the page answers with the current snapshot and the next open shows the fresh one.
 */
export async function refreshProjectInsightsIfStale(projectId: string, known?: ProjectIntegrations) {
  const db = createAdminClient();
  const cutoff = new Date(Date.now() - INSIGHTS_STALE_MS).toISOString();
  // Claim the refresh by bumping synced_at, so several opens at once start a single sync.
  const claimed = await db
    .from("project_insights")
    .update({ synced_at: new Date().toISOString() })
    .eq("project_id", projectId)
    .lt("synced_at", cutoff)
    .select("project_id");
  if (claimed.error) return;
  if (!claimed.data?.length) {
    // Nothing claimed: either fresh, or no snapshot yet (then sync, if anything is connected).
    const existing = await db.from("project_insights").select("project_id").eq("project_id", projectId).maybeSingle();
    if (existing.error || existing.data) return;
  }
  const integrations = known ?? (await loadProjectIntegrations(projectId).catch(() => null));
  if (!integrations || !hasSource(integrations)) return;
  await syncProjectInsights(integrations).catch((error) => console.error("[insights] refresh failed", projectId, error));
}

/** Refreshes every stale project of one client (the client app's overview). */
export async function refreshClientInsightsIfStale(clientId: string) {
  const rows = await selectIntegrations({ clientId }).catch(() => []);
  for (const row of rows.filter(hasSource)) await refreshProjectInsightsIfStale(row.project_id, row);
}

/** Nightly: every project with at least one source connected. */
export async function syncAllProjectInsights() {
  const rows = (await selectIntegrations()).filter(hasSource);
  let failed = 0;
  // Sequential keeps us well under Google's per-user rate limits.
  for (const row of rows) {
    try {
      const { errors } = await syncProjectInsights(row);
      if (Object.keys(errors).length) failed++;
    } catch (error) {
      failed++;
      console.error("[insights] sync failed", row.project_id, error);
    }
  }
  return { projects: rows.length, withErrors: failed };
}
