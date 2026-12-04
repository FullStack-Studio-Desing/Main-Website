"use client";

import { startTransition, useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import { BarChart3, Megaphone, RefreshCw, Search, Settings2, Users, type LucideIcon } from "lucide-react";
import type { ActionState } from "@/lib/portal/types";
import { syncProjectInsightsNow } from "@/lib/portal/insights-actions";
import type { InsightsPanelData } from "@/components/studio/project/ProjectDataSources";
import { AdsHero, SearchHero, TrafficHero } from "@/components/studio/InsightsCards";
import { relativeTime } from "@/components/studio/project/labels";
import { Alert } from "@/components/studio/ui";
import { Button } from "@/components/ui/button";

/** Matches INSIGHTS_STALE_MS in src/server/insights/sync.ts. */
const STALE_MS = 30 * 60_000;
const SETUP_HREF = "#sources";
const card = "w-full max-w-none";

const sourceLabels: Record<string, string> = {
  search: "Search Console",
  traffic: "Google Analytics",
  googleAds: "Google Ads",
  metaAds: "Meta ads",
};

/** Top of the admin project page: this site's search, traffic, and ads numbers, kept fresh on open. */
export function ProjectPerformance({ projectId, data }: { projectId: string; data: InsightsPanelData }) {
  const [syncState, syncAction, syncing] = useActionState<ActionState, FormData>(syncProjectInsightsNow.bind(null, projectId), null);
  const integrations = data.integrations;
  const snapshot = data.snapshot;
  const syncedAt = snapshot?.synced_at;
  const canSync = Boolean(integrations) && !data.schemaMissing;

  // Opening a client with old numbers refreshes them, once per visit, so nobody has to press Sync.
  const autoSynced = useRef(false);
  useEffect(() => {
    if (autoSynced.current || !canSync) return;
    if (syncedAt && Date.now() - new Date(syncedAt).getTime() < STALE_MS) return;
    autoSynced.current = true;
    startTransition(() => syncAction(new FormData()));
  }, [canSync, syncedAt, syncAction]);

  // Rendered after mount so the server and browser agree on "x minutes ago".
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const search = snapshot?.data.search;
  const traffic = snapshot?.data.traffic;
  const ads = snapshot?.data.ads;
  const has = {
    search: Boolean(integrations?.gsc_site_url),
    traffic: Boolean(integrations?.ga4_property_id),
    ads: Boolean(integrations?.google_ads_customer_id || integrations?.meta_ad_account_id),
  };
  const connected = has.search || has.traffic || has.ads;
  const errors = Object.entries(snapshot?.errors ?? {});
  // An auto-sync that worked needs no banner; failures still show.
  const syncError = syncState?.error;

  const status = syncing
    ? "Updating now…"
    : syncedAt && now
      ? `Updated ${relativeTime(syncedAt, now)} · refreshes automatically`
      : connected
        ? "Waiting for the first sync"
        : "No data sources connected";

  return (
    <section aria-labelledby="performance-title" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <h2 id="performance-title" className="text-lg font-semibold tracking-tight">
            Performance
          </h2>
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            {syncing ? <RefreshCw className="size-3.5 animate-spin" /> : connected ? <span className="size-2 rounded-full bg-emerald-500" /> : null}
            {status}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {canSync && connected ? (
            <form action={syncAction}>
              <Button type="submit" variant="ghost" size="sm" disabled={syncing} aria-label="Refresh numbers now">
                <RefreshCw className={syncing ? "animate-spin" : undefined} />
                <span className="hidden sm:inline">Refresh</span>
              </Button>
            </form>
          ) : null}
          <Button asChild variant="outline" size="sm">
            <a href={SETUP_HREF}>
              <Settings2 />
              Data sources
            </a>
          </Button>
        </div>
      </div>

      {data.schemaMissing ? (
        <Alert tone="notice">
          Run <code className="font-mono text-[13px]">supabase/migrations/20261204190000_project_insights.sql</code> in Supabase to turn on client numbers.
        </Alert>
      ) : !connected ? (
        <ConnectPrompt
          icon={BarChart3}
          title="See this site's results here"
          detail="Connect this site's Search Console, Google Analytics, or an ad account and its clicks, visitors, and leads show up here and in the client's app."
          cta="Connect data sources"
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {search ? (
            <SearchHero data={search} className={card} chartHeight={88} />
          ) : (
            <Placeholder icon={Search} title="Google Search" connected={has.search} syncing={syncing} detail="Connect Search Console" />
          )}
          {traffic ? (
            <TrafficHero data={traffic} className={card} chartHeight={88} />
          ) : (
            <Placeholder icon={Users} title="Website traffic" connected={has.traffic} syncing={syncing} detail="Connect Google Analytics" />
          )}
          {ads ? (
            <AdsHero data={ads} className={card} chartHeight={88} />
          ) : (
            <Placeholder icon={Megaphone} title="Paid ads" connected={has.ads} syncing={syncing} detail="Connect Google Ads or Meta" />
          )}
        </div>
      )}

      {syncError ? <Alert tone="error">{syncError}</Alert> : null}
      {!syncError && errors.length ? (
        <Alert tone="error">
          {errors.map(([source, message]) => `${sourceLabels[source] ?? source}: ${message}`).join(" · ")}
        </Alert>
      ) : null}
    </section>
  );
}

/** Empty slot for a source: a link to connect it, or a waiting note when it's connected but has no numbers yet. */
function Placeholder({
  icon: Icon,
  title,
  detail,
  connected,
  syncing,
}: {
  icon: LucideIcon;
  title: string;
  detail: string;
  connected: boolean;
  syncing: boolean;
}) {
  const body = (
    <>
      <Icon className="size-6 text-muted-foreground" strokeWidth={2} />
      <span className="text-[15px] font-semibold">{title}</span>
      <span className="text-sm text-muted-foreground">
        {connected ? (syncing ? "Loading numbers…" : "Connected · no numbers yet") : `${detail} →`}
      </span>
    </>
  );
  const classes =
    "flex min-h-[200px] flex-col items-center justify-center gap-1.5 rounded-[20px] border border-dashed p-6 text-center";
  return connected ? (
    <div className={classes}>{body}</div>
  ) : (
    <a href={SETUP_HREF} className={`${classes} transition-colors hover:bg-muted/60`}>
      {body}
    </a>
  );
}

function ConnectPrompt({ icon: Icon, title, detail, cta }: { icon: LucideIcon; title: string; detail: ReactNode; cta: string }) {
  return (
    <div className="flex flex-col items-start gap-4 rounded-[20px] border border-dashed p-6 sm:flex-row sm:items-center">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-400">
        <Icon className="size-5" />
      </span>
      <div className="min-w-0 flex-1 space-y-1">
        <p className="font-semibold">{title}</p>
        <p className="max-w-[60ch] text-sm text-muted-foreground">{detail}</p>
      </div>
      <Button asChild size="sm">
        <a href={SETUP_HREF}>{cta}</a>
      </Button>
    </div>
  );
}
