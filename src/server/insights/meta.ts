import "server-only";
import { createAdminClient, hasServiceRole } from "@/lib/supabase/admin";

/**
 * Meta (Facebook/Instagram) ad insights. The token is pasted in Admin → Config
 * (a Business Manager System User token with ads_read); META_ACCESS_TOKEN in the
 * server env still works and wins when both are set.
 */

const LEAD_ACTIONS = new Set(["lead", "onsite_conversion.lead_grouped", "offsite_conversion.fb_pixel_lead"]);

function graphVersion() {
  return process.env.META_GRAPH_VERSION?.trim() || "v21.0";
}

export type MetaConnection =
  | { status: "connected"; source: "env" | "admin"; accountName: string | null; last4: string; updatedAt: string | null }
  | { status: "not_connected" }
  | { status: "schema" };

async function loadStoredToken(): Promise<{ row: { access_token: string; account_name: string | null; updated_at: string } | null; schema?: boolean }> {
  if (!hasServiceRole()) return { row: null };
  const res = await createAdminClient().from("admin_meta_insights").select("access_token, account_name, updated_at").eq("id", 1).maybeSingle();
  if (res.error) {
    if (res.error.code === "42P01" || res.error.code === "PGRST205") return { row: null, schema: true };
    console.error("[meta-insights] load failed", res.error.message);
    return { row: null };
  }
  return { row: res.data ?? null };
}

/** The token to call Meta with, or null when none is set. */
export async function metaAccessToken() {
  const env = process.env.META_ACCESS_TOKEN?.trim();
  if (env) return env;
  return (await loadStoredToken()).row?.access_token ?? null;
}

export async function getMetaConnection(): Promise<MetaConnection> {
  const env = process.env.META_ACCESS_TOKEN?.trim();
  if (env) return { status: "connected", source: "env", accountName: null, last4: env.slice(-4), updatedAt: null };
  const { row, schema } = await loadStoredToken();
  if (schema) return { status: "schema" };
  if (!row) return { status: "not_connected" };
  return { status: "connected", source: "admin", accountName: row.account_name, last4: row.access_token.slice(-4), updatedAt: row.updated_at };
}

export async function isMetaAdsConfigured() {
  return (await metaAccessToken()) !== null;
}

/** Checks the token with Meta, then stores it. Returns the name Meta reports for it. */
export async function saveMetaToken(token: string, userId: string) {
  const res = await fetch(`https://graph.facebook.com/${graphVersion()}/me?fields=id,name&access_token=${encodeURIComponent(token)}`, { cache: "no-store" });
  const body = (await res.json().catch(() => null)) as { id?: string; name?: string; error?: { message?: string } } | null;
  if (!res.ok || !body?.id) throw new Error(body?.error?.message ?? "Meta did not accept that token.");
  const saved = await createAdminClient()
    .from("admin_meta_insights")
    .upsert({ id: 1, access_token: token, account_name: body.name ?? body.id, set_by: userId }, { onConflict: "id" });
  if (saved.error) {
    if (saved.error.code === "42P01" || saved.error.code === "PGRST205") {
      throw new Error("Run supabase/migrations/20261203200000_meta_insights_token.sql in Supabase first.");
    }
    throw new Error("Could not save the Meta token.");
  }
  return body.name ?? body.id;
}

export async function removeMetaToken() {
  await createAdminClient().from("admin_meta_insights").delete().eq("id", 1);
}

/** Confirms a token can read this ad account; returns the account's name. */
export async function checkMetaAdAccount(adAccountId: string, token: string) {
  const res = await fetch(
    `https://graph.facebook.com/${graphVersion()}/act_${adAccountId}?fields=name&access_token=${encodeURIComponent(token)}`,
    { cache: "no-store" },
  );
  const body = (await res.json().catch(() => null)) as { name?: string; error?: { message?: string } } | null;
  if (!res.ok) throw new Error(body?.error?.message ?? "Meta did not accept that token for this ad account.");
  return body?.name ?? `act_${adAccountId}`;
}

export async function fetchMetaAds(adAccountId: string, clientToken?: string | null) {
  const token = clientToken || (await metaAccessToken());
  if (!token) throw new Error("Add this client's Meta access token on their Insights tab.");
  const since = new Date(Date.now() - 60 * 86_400_000).toISOString().slice(0, 10);
  const until = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
  const params = new URLSearchParams({
    fields: "spend,actions",
    time_range: JSON.stringify({ since, until }),
    time_increment: "1",
    limit: "100",
    access_token: token,
  });
  const days: { date: string; spend: number; leads: number }[] = [];
  let url: string | null = `https://graph.facebook.com/${graphVersion()}/act_${adAccountId}/insights?${params.toString()}`;
  while (url) {
    const res: Response = await fetch(url, { cache: "no-store" });
    const body = (await res.json().catch(() => null)) as {
      data?: { date_start: string; spend?: string; actions?: { action_type: string; value: string }[] }[];
      paging?: { next?: string };
      error?: { message?: string };
    } | null;
    if (!res.ok) throw new Error(body?.error?.message ?? `Meta returned ${res.status}.`);
    for (const row of body?.data ?? []) {
      // Count one lead type only, so a lead reported under several action types isn't double-counted.
      const leadAction = (row.actions ?? []).find((action) => LEAD_ACTIONS.has(action.action_type));
      days.push({ date: row.date_start, spend: Number(row.spend ?? 0), leads: Number(leadAction?.value ?? 0) });
    }
    url = body?.paging?.next ?? null;
  }
  return days;
}
