import "server-only";

/**
 * Meta (Facebook/Instagram) ad insights with a Business Manager System User token
 * (META_ACCESS_TOKEN, ads_read). Daily spend and leads for the last 60 days.
 */
export function isMetaAdsConfigured() {
  return Boolean(process.env.META_ACCESS_TOKEN?.trim());
}

const LEAD_ACTIONS = new Set(["lead", "onsite_conversion.lead_grouped", "offsite_conversion.fb_pixel_lead"]);

export async function fetchMetaAds(adAccountId: string) {
  const token = process.env.META_ACCESS_TOKEN?.trim();
  if (!token) throw new Error("Add META_ACCESS_TOKEN to enable Meta ads.");
  const version = process.env.META_GRAPH_VERSION?.trim() || "v21.0";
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
  let url: string | null = `https://graph.facebook.com/${version}/act_${adAccountId}/insights?${params.toString()}`;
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
