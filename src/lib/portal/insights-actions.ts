"use server";

import { revalidatePath } from "next/cache";
import { isSchemaError } from "@/lib/portal/errors";
import { requireAdmin } from "@/lib/portal/session";
import type { ActionState } from "@/lib/portal/types";
import { isUuid } from "@/lib/portal/validators";
import { createAdminClient, hasServiceRole } from "@/lib/supabase/admin";
import { disconnectGoogleInsights } from "@/server/google/insights";
import { checkMetaAdAccount, removeMetaToken, saveMetaToken } from "@/server/insights/meta";
import { loadProjectIntegrations, syncProjectInsights, type ProjectIntegrations } from "@/server/insights/sync";

const MIGRATION = "supabase/migrations/20261204190000_project_insights.sql";

async function adminReady(): Promise<string | null> {
  const session = await requireAdmin();
  if (session.kind !== "ready") return "Sign in as an admin first.";
  if (!hasServiceRole()) return "Insights need SUPABASE_SERVICE_ROLE_KEY on the server.";
  return null;
}

/** "123456789" or "properties/123456789" → "123456789". */
function cleanGa4(value: string) {
  return value.replace(/^properties\//, "").trim();
}

/** "123-456-7890" → "1234567890". */
function cleanAdsId(value: string) {
  return value.replace(/\D/g, "");
}

/** "act_1234" → "1234". */
function cleanMetaId(value: string) {
  return value.replace(/^act_/, "").replace(/\D/g, "");
}

/** The project and its client, or null. */
async function projectOf(projectId: string) {
  if (!isUuid(projectId)) return null;
  const res = await createAdminClient().from("projects").select("id, client_id").eq("id", projectId).maybeSingle();
  return res.data ? { id: res.data.id as string, clientId: res.data.client_id as string } : null;
}

function revalidateProject(project: { id: string; clientId: string }) {
  revalidatePath(`/admin/projects/${project.id}`);
  revalidatePath(`/admin/clients/${project.clientId}`);
}

/** Where one project's numbers come from (GA4, Search Console, Google Ads, Meta), then a first sync. */
export async function saveProjectIntegrations(projectId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const blocked = await adminReady();
  if (blocked) return { error: blocked };
  const project = await projectOf(projectId);
  if (!project) return { error: "That project could not be found." };

  const ga4 = cleanGa4(String(formData.get("ga4_property_id") ?? ""));
  const gsc = String(formData.get("gsc_site_url") ?? "").trim();
  const ads = cleanAdsId(String(formData.get("google_ads_customer_id") ?? ""));
  const meta = cleanMetaId(String(formData.get("meta_ad_account_id") ?? ""));

  if (ga4 && !/^[0-9]{4,20}$/.test(ga4)) return { error: "The GA4 property ID is a number, e.g. 123456789." };
  if (gsc && !/^(https?:\/\/|sc-domain:)/.test(gsc)) return { error: "Pick a Search Console site from the list." };
  if (ads && ads.length !== 10) return { error: "The Google Ads customer ID has 10 digits, e.g. 123-456-7890." };
  if (meta && !/^[0-9]{5,25}$/.test(meta)) return { error: "The Meta ad account ID is a number (act_ is optional)." };

  // The Meta token is write-only: blank keeps the saved one, "remove" clears it.
  const newToken = String(formData.get("meta_access_token") ?? "").trim();
  const clearToken = formData.get("meta_access_token_clear") === "on";
  if (newToken && newToken.length < 20) return { error: "Paste the full Meta access token." };
  if (newToken && !meta) return { error: "Add the Meta ad account ID too, so the token can be checked." };
  if (newToken) {
    try {
      await checkMetaAdAccount(meta, newToken);
    } catch (error) {
      return { error: `Meta rejected the token for ad account ${meta}: ${(error as Error).message}` };
    }
  }

  const db = createAdminClient();
  const existing = await db.from("project_integrations").select("meta_access_token").eq("project_id", project.id).maybeSingle();
  if (existing.error && isSchemaError(existing.error)) return { error: `Run ${MIGRATION} in Supabase first.` };
  const row: ProjectIntegrations = {
    project_id: project.id,
    client_id: project.clientId,
    ga4_property_id: ga4 || null,
    gsc_site_url: gsc || null,
    google_ads_customer_id: ads || null,
    meta_ad_account_id: meta || null,
    meta_access_token: clearToken ? null : newToken || (existing.data?.meta_access_token as string | null) || null,
  };
  const saved = await db.from("project_integrations").upsert(row, { onConflict: "project_id" });
  if (saved.error) {
    if (isSchemaError(saved.error)) return { error: `Run ${MIGRATION} in Supabase first.` };
    return { error: "Could not save the data sources." };
  }

  // Sync right away so the admin sees whether each source works.
  try {
    const { errors } = await syncProjectInsights(row);
    revalidateProject(project);
    const failed = Object.entries(errors);
    if (failed.length) return { error: `Saved, but some sources failed: ${failed.map(([key, message]) => `${key}: ${message}`).join(" · ")}` };
    return { notice: "Saved and synced. The client app shows the new numbers on its next refresh." };
  } catch (error) {
    revalidateProject(project);
    return { error: `Saved, but the sync failed: ${(error as Error).message}` };
  }
}

export async function syncProjectInsightsNow(projectId: string, _prev: ActionState): Promise<ActionState> {
  const blocked = await adminReady();
  if (blocked) return { error: blocked };
  const project = await projectOf(projectId);
  if (!project) return { error: "That project could not be found." };
  let integrations: ProjectIntegrations | null;
  try {
    integrations = await loadProjectIntegrations(project.id);
  } catch (error) {
    return { error: isSchemaError(error as { code?: string }) ? `Run ${MIGRATION} in Supabase first.` : (error as Error).message };
  }
  if (!integrations) return { error: "Connect at least one data source first." };
  try {
    const { errors } = await syncProjectInsights(integrations);
    revalidateProject(project);
    const failed = Object.entries(errors);
    return failed.length
      ? { error: failed.map(([key, message]) => `${key}: ${message}`).join(" · ") }
      : { notice: "Synced." };
  } catch (error) {
    return { error: (error as Error).message };
  }
}

export async function disconnectGoogleInsightsAction(): Promise<ActionState> {
  const blocked = await adminReady();
  if (blocked) return { error: blocked };
  await disconnectGoogleInsights();
  revalidatePath("/admin/config");
  return { notice: "Google Insights disconnected." };
}

/** Admin → Config → Meta ads: check the pasted token with Meta, then store it server-side. */
export async function saveMetaTokenAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const blocked = await adminReady();
  if (blocked) return { error: blocked };
  const session = await requireAdmin();
  if (session.kind !== "ready") return { error: "Sign in as an admin first." };
  const token = String(formData.get("meta_access_token") ?? "").trim();
  if (token.length < 20) return { error: "Paste the full access token from Meta Business Settings." };
  try {
    const name = await saveMetaToken(token, session.userId);
    revalidatePath("/admin/config");
    return { notice: `Meta connected as ${name}. Save and sync a client to pull their ads.` };
  } catch (error) {
    return { error: (error as Error).message };
  }
}

export async function removeMetaTokenAction(): Promise<ActionState> {
  const blocked = await adminReady();
  if (blocked) return { error: blocked };
  await removeMetaToken();
  revalidatePath("/admin/config");
  return { notice: "Meta token removed." };
}
