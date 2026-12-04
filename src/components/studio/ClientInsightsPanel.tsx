"use client";

import { startTransition, useActionState, useEffect, useRef } from "react";
import Link from "next/link";
import { RefreshCw } from "lucide-react";
import type { ActionState } from "@/lib/portal/types";
import { saveClientIntegrations, syncClientInsightsNow } from "@/lib/portal/insights-actions";
import { SubmitButton } from "@/components/studio/SubmitButton";
import { Alert, Field, SectionCard } from "@/components/studio/ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";

export type InsightsPanelData = {
  googleConnected: boolean;
  adsReady: boolean;
  metaReady: boolean;
  /** Pickers from the studio Google account; null when Google isn't connected or the list failed. */
  ga4Options: { id: string; label: string }[] | null;
  gscOptions: { id: string; label: string }[] | null;
  optionsError: string | null;
  integrations: {
    ga4_property_id: string | null;
    gsc_site_url: string | null;
    google_ads_customer_id: string | null;
    meta_ad_account_id: string | null;
    /** Last 4 characters of this client's saved Meta token; the token never reaches the browser. */
    meta_token_last4: string | null;
  } | null;
  snapshot: {
    synced_at: string;
    errors: Record<string, string>;
    data: {
      search?: { clicks: number; impressions: number; ctr: number; position: number; clicksDelta: number };
      traffic?: { users: number; sessions: number; keyEvents: number; usersDelta: number; topSource: string | null };
      ads?: { platform: string; spend: number; leads: number; costPerLead: number; leadsDelta: number };
    };
  } | null;
  schemaMissing: boolean;
};

const usd = (value: number) => value.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
/** Matches INSIGHTS_STALE_MS in src/server/insights/sync.ts. */
const STALE_MS = 30 * 60_000;

const delta = (value: number) => `${value >= 0 ? "+" : ""}${value}%`;

/** Admin → client → Insights: where this client's numbers come from, and what was last synced. */
export function ClientInsightsPanel({ clientId, data }: { clientId: string; data: InsightsPanelData }) {
  const [saveState, saveAction] = useActionState<ActionState, FormData>(saveClientIntegrations.bind(null, clientId), null);
  const [syncState, syncAction, syncing] = useActionState<ActionState, FormData>(syncClientInsightsNow.bind(null, clientId), null);

  // Opening a client with old numbers refreshes them, once per visit, so nobody has to press Sync now.
  const autoSynced = useRef(false);
  const syncedAt = data.snapshot?.synced_at;
  const canSync = Boolean(data.integrations) && !data.schemaMissing;
  useEffect(() => {
    if (autoSynced.current || !canSync) return;
    if (syncedAt && Date.now() - new Date(syncedAt).getTime() < STALE_MS) return;
    autoSynced.current = true;
    startTransition(() => syncAction(new FormData()));
  }, [canSync, syncedAt, syncAction]);

  if (data.schemaMissing) {
    return (
      <SectionCard title="Data sources" description="Show this client their search, traffic, and ad results in the app.">
        <p className="text-sm text-muted-foreground">
          Run <code className="font-mono text-[13px]">supabase/migrations/20261203170000_client_insights.sql</code> in Supabase, then refresh.
        </p>
      </SectionCard>
    );
  }

  const current = data.integrations;
  const snapshot = data.snapshot;

  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <SectionCard title="Data sources" description="Pick where this client's numbers come from. Leave a field empty to hide that card in their app.">
        {!data.googleConnected ? (
          <Alert tone="notice">
            Google isn&apos;t connected yet.{" "}
            <Link href="/admin/config" className="font-medium underline">
              Connect Google Insights in Settings
            </Link>{" "}
            to pick GA4 properties and Search Console sites.
          </Alert>
        ) : null}
        {data.optionsError ? <Alert tone="error">{data.optionsError}</Alert> : null}
        {/* Keyed on the saved values: after a save the fields show what is stored, not the first render's defaults. */}
        <form key={JSON.stringify(current)} action={saveAction} className="mt-4 space-y-4">
          {saveState?.error ? <Alert tone="error">{saveState.error}</Alert> : null}
          {saveState?.notice ? <Alert tone="notice">{saveState.notice}</Alert> : null}

          <Field label="Google Analytics 4 property" hint="Website traffic card: users, sessions, key events.">
            {data.ga4Options ? (
              <NativeSelect name="ga4_property_id" defaultValue={current?.ga4_property_id ?? ""}>
                <option value="">Not connected</option>
                {current?.ga4_property_id && !data.ga4Options.some((option) => option.id === current.ga4_property_id) ? (
                  <option value={current.ga4_property_id}>Saved property {current.ga4_property_id} (not visible to the connected Google account)</option>
                ) : null}
                {data.ga4Options.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </NativeSelect>
            ) : (
              <Input name="ga4_property_id" placeholder="Property ID, e.g. 123456789" defaultValue={current?.ga4_property_id ?? ""} />
            )}
          </Field>

          <Field label="Search Console site" hint="Google Search card: clicks, impressions, CTR, position.">
            {data.gscOptions ? (
              <NativeSelect name="gsc_site_url" defaultValue={current?.gsc_site_url ?? ""}>
                <option value="">Not connected</option>
                {current?.gsc_site_url && !data.gscOptions.some((option) => option.id === current.gsc_site_url) ? (
                  <option value={current.gsc_site_url}>Saved site {current.gsc_site_url} (not visible to the connected Google account)</option>
                ) : null}
                {data.gscOptions.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </NativeSelect>
            ) : (
              <Input name="gsc_site_url" placeholder="sc-domain:example.com or https://example.com/" defaultValue={current?.gsc_site_url ?? ""} />
            )}
          </Field>

          <Field
            label="Google Ads customer ID"
            hint={data.adsReady ? "Paid ads card. Format 123-456-7890." : "Saved now; syncs once GOOGLE_ADS_DEVELOPER_TOKEN is set."}
          >
            <Input name="google_ads_customer_id" placeholder="123-456-7890" defaultValue={current?.google_ads_customer_id ?? ""} />
          </Field>

          <Field label="Meta ad account ID" hint="Paid ads card (Facebook/Instagram). Find it in Meta Ads Manager; act_ is optional.">
            <Input name="meta_ad_account_id" placeholder="act_1234567890" defaultValue={current?.meta_ad_account_id ?? ""} />
          </Field>

          <Field
            label="Meta access token"
            hint={
              current?.meta_token_last4
                ? `Saved (••••${current.meta_token_last4}). Leave blank to keep it, or paste a new one to replace it.`
                : data.metaReady
                  ? "Optional: this client's own token. Without one, the studio token from Config is used."
                  : "This client's token (System User token with ads_read). It's checked with Meta and never shown again."
            }
          >
            <Input name="meta_access_token" type="password" autoComplete="off" spellCheck={false} placeholder={current?.meta_token_last4 ? `••••${current.meta_token_last4}` : "EAA…"} />
          </Field>
          {current?.meta_token_last4 ? (
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              <input type="checkbox" name="meta_access_token_clear" className="size-4" />
              Remove this client&apos;s Meta token
            </label>
          ) : null}

          <SubmitButton pendingLabel="Saving and syncing">Save and sync</SubmitButton>
        </form>
      </SectionCard>

      <SectionCard
        title="What the client sees"
        description={
          syncing
            ? "Updating…"
            : snapshot
              ? `Updates automatically. Last synced ${new Date(snapshot.synced_at).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}`
              : "Not synced yet."
        }
        action={
          current ? (
            <form action={syncAction}>
              <Button type="submit" variant="outline" size="sm" disabled={syncing}>
                <RefreshCw className={syncing ? "animate-spin" : undefined} />
                {syncing ? "Syncing" : "Sync now"}
              </Button>
            </form>
          ) : undefined
        }
      >
        {syncState?.error ? <Alert tone="error">{syncState.error}</Alert> : null}
        {syncState?.notice ? <Alert tone="notice">{syncState.notice}</Alert> : null}
        {!snapshot || (!snapshot.data.search && !snapshot.data.traffic && !snapshot.data.ads) ? (
          <p className="text-sm text-muted-foreground">No numbers yet. Connect a source and save; the cards appear in the client app after the first sync.</p>
        ) : (
          <dl className="space-y-4 text-sm">
            {snapshot.data.search ? (
              <Metric label="Google Search · 28 days" badge={delta(snapshot.data.search.clicksDelta)}>
                {snapshot.data.search.clicks.toLocaleString()} clicks · {snapshot.data.search.impressions.toLocaleString()} impressions ·{" "}
                {(snapshot.data.search.ctr * 100).toFixed(1)}% CTR · position {snapshot.data.search.position.toFixed(1)}
              </Metric>
            ) : null}
            {snapshot.data.traffic ? (
              <Metric label="Website traffic · 28 days" badge={delta(snapshot.data.traffic.usersDelta)}>
                {snapshot.data.traffic.users.toLocaleString()} users · {snapshot.data.traffic.sessions.toLocaleString()} sessions ·{" "}
                {snapshot.data.traffic.keyEvents} key events{snapshot.data.traffic.topSource ? ` · top: ${snapshot.data.traffic.topSource}` : ""}
              </Metric>
            ) : null}
            {snapshot.data.ads ? (
              <Metric label={`Paid ads · ${snapshot.data.ads.platform} · 30 days`} badge={delta(snapshot.data.ads.leadsDelta)}>
                {usd(snapshot.data.ads.spend)} spend · {snapshot.data.ads.leads} leads · {usd(snapshot.data.ads.costPerLead)} per lead
              </Metric>
            ) : null}
          </dl>
        )}
        {snapshot && Object.keys(snapshot.errors ?? {}).length ? (
          <div className="mt-4 space-y-2">
            {Object.entries(snapshot.errors).map(([source, message]) => (
              <Alert key={source} tone="error">
                {source}: {message}
              </Alert>
            ))}
          </div>
        ) : null}
      </SectionCard>
    </div>
  );
}

function Metric({ label, badge, children }: { label: string; badge: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <dt className="flex items-center gap-2 font-medium">
        {label}
        <Badge variant="outline">{badge}</Badge>
      </dt>
      <dd className="text-muted-foreground">{children}</dd>
    </div>
  );
}
