import "server-only";
import { createAdminClient, hasServiceRole } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { ClientRecord, PortalLogin } from "@/lib/portal/types";

/**
 * Portal logins for one company. Client RLS only exposes the caller's own
 * profile, so this reads with the service role, always filtered by client_id.
 */
export async function listCompanyLogins(clientId: string): Promise<PortalLogin[] | null> {
  if (!hasServiceRole()) return null;
  const db = createAdminClient();
  const res = await db
    .from("profiles")
    .select("id, email, full_name")
    .eq("client_id", clientId)
    .eq("role", "client")
    .order("email", { ascending: true });
  if (res.error) {
    console.error("[portal] company logins", res.error.message);
    return null;
  }
  return (res.data as PortalLogin[] | null) ?? [];
}

/** Every email the studio knows for this company. Used to match calendar invites. */
export function companyEmails(client: ClientRecord, logins: PortalLogin[] = []): string[] {
  const emails = [
    client.email,
    ...(client.contacts ?? []).filter((c) => c.kind === "email").map((c) => c.value),
    ...(client.people ?? []).map((p) => p.email ?? ""),
    ...logins.map((login) => login.email),
  ];
  return [...new Set(emails.map((email) => email.trim().toLowerCase()).filter(Boolean))];
}

/** Emails for a company without loading the full bundle (overview fast path). */
export async function loadCompanyEmails(clientId: string, primaryEmail: string): Promise<string[]> {
  const supabase = await createClient();
  const [contactsRes, peopleRes, logins] = await Promise.all([
    supabase.from("client_contacts").select("value").eq("client_id", clientId).eq("kind", "email"),
    supabase.from("client_people").select("email").eq("client_id", clientId),
    listCompanyLogins(clientId),
  ]);
  const emails = [
    primaryEmail,
    ...((contactsRes.data ?? []) as { value: string }[]).map((row) => row.value),
    ...((peopleRes.data ?? []) as { email: string | null }[]).map((row) => row.email ?? ""),
    ...(logins ?? []).map((login) => login.email),
  ];
  return [...new Set(emails.map((email) => email.trim().toLowerCase()).filter(Boolean))];
}
