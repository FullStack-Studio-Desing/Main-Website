import "server-only";
import { str, toFormData } from "@/lib/mobile/admin-http";

/** App JSON → the field names ProjectForm.tsx posts (parseProject reads these). */
export function projectFields(body: Record<string, unknown>, withClient: boolean) {
  return {
    ...(withClient ? { client_id: str(body.clientId) } : {}),
    name: str(body.name),
    status: str(body.status),
    budget: str(body.budget),
    started_on: str(body.startedOn),
    due_on: str(body.dueOn),
    description: str(body.description),
    notes: str(body.notes),
  };
}

/** ProjectDataSources form fields (project insights; also the client endpoints that map to a project). */
export function integrationsForm(body: Record<string, unknown>) {
  return toFormData({
    ga4_property_id: str(body.ga4_property_id),
    gsc_site_url: str(body.gsc_site_url),
    google_ads_customer_id: str(body.google_ads_customer_id),
    meta_ad_account_id: str(body.meta_ad_account_id),
    meta_access_token: str(body.meta_access_token),
    meta_access_token_clear: body.meta_access_token_clear === true,
  });
}
