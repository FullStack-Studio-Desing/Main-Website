"use client";

import { useActionState } from "react";
import Link from "next/link";
import type { ActionState } from "@/lib/portal/types";
import { saveProjectIntegrations } from "@/lib/portal/insights-actions";
import { SubmitButton } from "@/components/studio/SubmitButton";
import { Alert, Field, SectionCard } from "@/components/studio/ui";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import type { InsightsSnapshot, SyncErrors } from "@/server/insights/sync";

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
    /** Last 4 characters of this project's saved Meta token; the token never reaches the browser. */
    meta_token_last4: string | null;
  } | null;
  snapshot: { synced_at: string; errors: SyncErrors; data: InsightsSnapshot } | null;
  schemaMissing: boolean;
};

/** Admin → project → Data sources: where this site's numbers come from. The numbers show in ProjectPerformance. */
export function ProjectDataSources({ projectId, data }: { projectId: string; data: InsightsPanelData }) {
  const [saveState, saveAction] = useActionState<ActionState, FormData>(saveProjectIntegrations.bind(null, projectId), null);

  if (data.schemaMissing) {
    return (
      <SectionCard title="Data sources" description="Show this site's search, traffic, and ad results in the client app.">
        <p className="text-sm text-muted-foreground">
          Run <code className="font-mono text-[13px]">supabase/migrations/20261204190000_project_insights.sql</code> in Supabase, then refresh.
        </p>
      </SectionCard>
    );
  }

  const current = data.integrations;

  return (
    <SectionCard id="sources" title="Data sources" description="Pick where this site's numbers come from. Leave a field empty to hide that card in the client app.">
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
                ? "Optional: this project's own token. Without one, the studio token from Config is used."
                : "This project's token (System User token with ads_read). It's checked with Meta and never shown again."
          }
        >
          <Input name="meta_access_token" type="password" autoComplete="off" spellCheck={false} placeholder={current?.meta_token_last4 ? `••••${current.meta_token_last4}` : "EAA…"} />
        </Field>
        {current?.meta_token_last4 ? (
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <input type="checkbox" name="meta_access_token_clear" className="size-4" />
            Remove this project&apos;s Meta token
          </label>
        ) : null}

        <SubmitButton pendingLabel="Saving and syncing">Save and sync</SubmitButton>
      </form>
    </SectionCard>
  );
}
