import "server-only";
import { createAdminClient, hasServiceRole } from "@/lib/supabase/admin";

/**
 * The studio's one Google connection for client insights: read-only Analytics and
 * Search Console (plus Google Ads). Uses the same OAuth client as Google Calendar
 * but its own token row, so connecting one never disturbs the other.
 */

const AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const REVOKE_URL = "https://oauth2.googleapis.com/revoke";
const USERINFO_URL = "https://www.googleapis.com/oauth2/v2/userinfo";
const SCOPES = [
  "https://www.googleapis.com/auth/analytics.readonly",
  "https://www.googleapis.com/auth/webmasters.readonly",
  "https://www.googleapis.com/auth/adwords",
  "https://www.googleapis.com/auth/userinfo.email",
];

type TokenRow = {
  google_email: string;
  refresh_token: string;
  access_token: string | null;
  access_token_expires_at: string | null;
  connected_at: string;
};

type TokenResponse = { access_token: string; expires_in: number; refresh_token?: string; scope?: string };

function siteOrigin() {
  return (
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
    "http://localhost:3000"
  );
}

export function isGoogleInsightsConfigured() {
  return Boolean(process.env.GOOGLE_CLIENT_ID?.trim() && process.env.GOOGLE_CLIENT_SECRET?.trim());
}

export function googleInsightsRedirectUri() {
  return `${siteOrigin()}/api/google/insights/callback`;
}

function credentials() {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) throw new Error("Google OAuth is not configured.");
  return { clientId, clientSecret };
}

export function buildInsightsAuthUrl(state: string) {
  const params = new URLSearchParams({
    client_id: credentials().clientId,
    redirect_uri: googleInsightsRedirectUri(),
    response_type: "code",
    scope: SCOPES.join(" "),
    access_type: "offline",
    prompt: "consent",
    state,
  });
  return `${AUTH_URL}?${params.toString()}`;
}

async function tokenRequest(body: Record<string, string>): Promise<TokenResponse> {
  const { clientId, clientSecret } = credentials();
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, ...body }),
    cache: "no-store",
  });
  if (!res.ok) {
    console.error("[google-insights] token request failed", res.status, await res.text());
    throw new Error("Google rejected the request. Reconnect Google Insights in Settings.");
  }
  return (await res.json()) as TokenResponse;
}

export async function saveGoogleInsightsConnection(userId: string, code: string) {
  if (!hasServiceRole()) throw new Error("Service role is required to store Google tokens.");
  const tokens = await tokenRequest({ code, redirect_uri: googleInsightsRedirectUri(), grant_type: "authorization_code" });
  if (!tokens.refresh_token) {
    throw new Error("Google did not return a refresh token. Remove the app from your Google account and try again.");
  }
  const who = await fetch(USERINFO_URL, { headers: { Authorization: `Bearer ${tokens.access_token}` }, cache: "no-store" });
  const email = ((await who.json().catch(() => ({}))) as { email?: string }).email?.toLowerCase() || "unknown@google";
  const saved = await createAdminClient()
    .from("admin_google_insights")
    .upsert(
      {
        id: 1,
        google_email: email,
        refresh_token: tokens.refresh_token,
        access_token: tokens.access_token,
        access_token_expires_at: new Date(Date.now() + Math.max(tokens.expires_in - 60, 60) * 1000).toISOString(),
        scopes: tokens.scope ?? SCOPES.join(" "),
        connected_by: userId,
        connected_at: new Date().toISOString(),
      },
      { onConflict: "id" },
    );
  if (saved.error) {
    console.error("[google-insights] save failed", saved.error.message);
    throw new Error("Could not save the Google Insights connection.");
  }
  return { googleEmail: email };
}

export type InsightsConnection =
  | { status: "connected"; googleEmail: string; connectedAt: string }
  | { status: "not_connected" }
  | { status: "not_configured" }
  | { status: "schema" };

async function loadRow(): Promise<{ row: TokenRow | null; schema?: boolean }> {
  if (!hasServiceRole()) return { row: null };
  const res = await createAdminClient()
    .from("admin_google_insights")
    .select("google_email, refresh_token, access_token, access_token_expires_at, connected_at")
    .eq("id", 1)
    .maybeSingle();
  if (res.error) {
    if (res.error.code === "42P01" || res.error.code === "PGRST205") return { row: null, schema: true };
    console.error("[google-insights] load failed", res.error.message);
    return { row: null };
  }
  return { row: (res.data as TokenRow | null) ?? null };
}

export async function getInsightsConnection(): Promise<InsightsConnection> {
  if (!isGoogleInsightsConfigured()) return { status: "not_configured" };
  const { row, schema } = await loadRow();
  if (schema) return { status: "schema" };
  if (!row) return { status: "not_connected" };
  return { status: "connected", googleEmail: row.google_email, connectedAt: row.connected_at };
}

/** A fresh access token for the studio connection, refreshing it when needed. */
export async function googleAccessToken(): Promise<string> {
  const { row } = await loadRow();
  if (!row) throw new Error("Google Insights is not connected. Connect it in Settings.");
  const expires = row.access_token_expires_at ? Date.parse(row.access_token_expires_at) : 0;
  if (row.access_token && expires > Date.now() + 30_000) return row.access_token;
  const refreshed = await tokenRequest({ refresh_token: row.refresh_token, grant_type: "refresh_token" });
  await createAdminClient()
    .from("admin_google_insights")
    .update({
      access_token: refreshed.access_token,
      access_token_expires_at: new Date(Date.now() + Math.max(refreshed.expires_in - 60, 60) * 1000).toISOString(),
      ...(refreshed.refresh_token ? { refresh_token: refreshed.refresh_token } : {}),
    })
    .eq("id", 1);
  return refreshed.access_token;
}

export async function disconnectGoogleInsights() {
  const { row } = await loadRow();
  if (!row) return;
  await fetch(`${REVOKE_URL}?token=${encodeURIComponent(row.refresh_token)}`, { method: "POST" }).catch(() => undefined);
  await createAdminClient().from("admin_google_insights").delete().eq("id", 1);
}

// ---------------------------------------------------------------- Google APIs

async function googleJson<T>(url: string, init: RequestInit = {}, extraHeaders: Record<string, string> = {}): Promise<T> {
  const token = await googleAccessToken();
  const res = await fetch(url, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...extraHeaders },
    cache: "no-store",
  });
  const body = (await res.json().catch(() => null)) as (T & { error?: { message?: string } }) | null;
  if (!res.ok) {
    const message = body?.error?.message ?? `Google returned ${res.status}.`;
    throw new Error(message.length > 240 ? `${message.slice(0, 240)}…` : message);
  }
  return body as T;
}

export type PropertyOption = { id: string; label: string };

/** GA4 properties the connected Google account can read, for the admin picker. */
export async function listGa4Properties(): Promise<PropertyOption[]> {
  const options: PropertyOption[] = [];
  let pageToken = "";
  do {
    const page = await googleJson<{
      accountSummaries?: { displayName?: string; propertySummaries?: { property: string; displayName?: string }[] }[];
      nextPageToken?: string;
    }>(`https://analyticsadmin.googleapis.com/v1beta/accountSummaries?pageSize=200${pageToken ? `&pageToken=${pageToken}` : ""}`);
    for (const account of page.accountSummaries ?? []) {
      for (const property of account.propertySummaries ?? []) {
        const id = property.property.replace("properties/", "");
        options.push({ id, label: `${account.displayName ?? "Account"} · ${property.displayName ?? id} (${id})` });
      }
    }
    pageToken = page.nextPageToken ?? "";
  } while (pageToken);
  return options.sort((a, b) => a.label.localeCompare(b.label));
}

/** Search Console sites the connected Google account can read. */
export async function listSearchConsoleSites(): Promise<PropertyOption[]> {
  const data = await googleJson<{ siteEntry?: { siteUrl: string; permissionLevel: string }[] }>(
    "https://www.googleapis.com/webmasters/v3/sites",
  );
  return (data.siteEntry ?? [])
    .filter((site) => site.permissionLevel !== "siteUnverifiedUser")
    .map((site) => ({ id: site.siteUrl, label: site.siteUrl.replace(/^sc-domain:/, "Domain: ") }))
    .sort((a, b) => a.label.localeCompare(b.label));
}

type Ga4Report = { rows?: { dimensionValues?: { value: string }[]; metricValues?: { value: string }[] }[] };

function ga4Report(propertyId: string, body: Record<string, unknown>) {
  return googleJson<Ga4Report>(`https://analyticsdata.googleapis.com/v1beta/properties/${propertyId}:runReport`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

const metricNumber = (report: Ga4Report, index: number) => Number(report.rows?.[0]?.metricValues?.[index]?.value ?? 0);

/** Last 28 days of GA4 traffic vs the 28 before, with a daily users trend. */
export async function fetchGa4Traffic(propertyId: string) {
  const metrics = [{ name: "activeUsers" }, { name: "sessions" }, { name: "keyEvents" }];
  const [current, previous, daily, channels] = await Promise.all([
    ga4Report(propertyId, { dateRanges: [{ startDate: "28daysAgo", endDate: "yesterday" }], metrics }),
    ga4Report(propertyId, { dateRanges: [{ startDate: "56daysAgo", endDate: "29daysAgo" }], metrics }),
    ga4Report(propertyId, {
      dateRanges: [{ startDate: "28daysAgo", endDate: "yesterday" }],
      dimensions: [{ name: "date" }],
      metrics: [{ name: "activeUsers" }],
      orderBys: [{ dimension: { dimensionName: "date" } }],
    }),
    ga4Report(propertyId, {
      dateRanges: [{ startDate: "28daysAgo", endDate: "yesterday" }],
      dimensions: [{ name: "sessionDefaultChannelGroup" }],
      metrics: [{ name: "sessions" }],
      orderBys: [{ metric: { metricName: "sessions" }, desc: true }],
      limit: 1,
    }),
  ]);
  const users = metricNumber(current, 0);
  const before = metricNumber(previous, 0);
  return {
    period: "Last 28 days",
    users,
    sessions: metricNumber(current, 1),
    keyEvents: Math.round(metricNumber(current, 2)),
    usersDelta: percentChange(users, before),
    topSource: channels.rows?.[0]?.dimensionValues?.[0]?.value ?? null,
    trend: (daily.rows ?? []).map((row) => Number(row.metricValues?.[0]?.value ?? 0)),
  };
}

function isoDaysAgo(days: number) {
  return new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10);
}

type GscRows = { rows?: { keys?: string[]; clicks: number; impressions: number; ctr: number; position: number }[] };

/** Last 28 days of Search Console data (it lags ~3 days) vs the 28 before. */
export async function fetchSearchConsole(siteUrl: string) {
  const url = `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/searchAnalytics/query`;
  const query = (startDate: string, endDate: string, dimensions: string[] = []) =>
    googleJson<GscRows>(url, { method: "POST", body: JSON.stringify({ startDate, endDate, dimensions, rowLimit: 100 }) });
  const [current, previous, daily] = await Promise.all([
    query(isoDaysAgo(30), isoDaysAgo(3)),
    query(isoDaysAgo(58), isoDaysAgo(31)),
    query(isoDaysAgo(30), isoDaysAgo(3), ["date"]),
  ]);
  const totals = current.rows?.[0];
  return {
    period: "Last 28 days",
    clicks: Math.round(totals?.clicks ?? 0),
    impressions: Math.round(totals?.impressions ?? 0),
    ctr: totals?.ctr ?? 0,
    position: totals?.position ?? 0,
    clicksDelta: percentChange(totals?.clicks ?? 0, previous.rows?.[0]?.clicks ?? 0),
    trend: (daily.rows ?? []).map((row) => row.clicks),
  };
}

export function isGoogleAdsConfigured() {
  return Boolean(process.env.GOOGLE_ADS_DEVELOPER_TOKEN?.trim());
}

/** Last 30 days of Google Ads spend/leads (conversions) as daily buckets. */
export async function fetchGoogleAds(customerId: string) {
  const developerToken = process.env.GOOGLE_ADS_DEVELOPER_TOKEN?.trim();
  if (!developerToken) throw new Error("Add GOOGLE_ADS_DEVELOPER_TOKEN to enable Google Ads.");
  const version = process.env.GOOGLE_ADS_API_VERSION?.trim() || "v21";
  const loginCustomer = process.env.GOOGLE_ADS_LOGIN_CUSTOMER_ID?.replace(/\D/g, "");
  const rows = await googleJson<{ results?: { segments?: { date: string }; metrics?: { costMicros?: string; conversions?: number } }[] }[]>(
    `https://googleads.googleapis.com/${version}/customers/${customerId}/googleAds:searchStream`,
    {
      method: "POST",
      body: JSON.stringify({
        query:
          "SELECT segments.date, metrics.cost_micros, metrics.conversions FROM customer WHERE segments.date BETWEEN '" +
          isoDaysAgo(60) +
          "' AND '" +
          isoDaysAgo(1) +
          "'",
      }),
    },
    { "developer-token": developerToken, ...(loginCustomer ? { "login-customer-id": loginCustomer } : {}) },
  );
  return (rows ?? []).flatMap((batch) => batch.results ?? []).map((row) => ({
    date: row.segments?.date ?? "",
    spend: Number(row.metrics?.costMicros ?? 0) / 1_000_000,
    leads: Number(row.metrics?.conversions ?? 0),
  }));
}

export function percentChange(current: number, previous: number) {
  if (!previous) return current ? 100 : 0;
  return Math.round(((current - previous) / previous) * 100);
}
