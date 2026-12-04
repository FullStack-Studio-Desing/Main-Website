import "server-only";
import { createAdminClient, hasServiceRole } from "@/lib/supabase/admin";
import { isVaultConfigured } from "@/server/vault/crypto";

export const CREDENTIALS_MIGRATION = "supabase/migrations/20261204150000_project_credentials.sql";

/** A saved login as the page sees it: the password and notes stay on the server until revealed. */
export type ProjectCredential = {
  id: string;
  label: string;
  url: string | null;
  username: string | null;
  hasPassword: boolean;
  hasNotes: boolean;
  updated_at: string;
};

export type CredentialsResult =
  | { status: "ready"; items: ProjectCredential[] }
  | { status: "no_key" | "schema" | "unavailable" };

export async function listProjectCredentials(projectId: string): Promise<CredentialsResult> {
  if (!hasServiceRole()) return { status: "unavailable" };
  if (!isVaultConfigured()) return { status: "no_key" };
  const res = await createAdminClient()
    .from("project_credentials")
    .select("id, label, url, username, password_encrypted, notes_encrypted, updated_at")
    .eq("project_id", projectId)
    .order("label");
  if (res.error) {
    if (res.error.code === "42P01" || res.error.code === "PGRST205") return { status: "schema" };
    console.error("[vault] list failed", res.error.message);
    return { status: "unavailable" };
  }
  return {
    status: "ready",
    items: (res.data ?? []).map((row) => ({
      id: row.id as string,
      label: row.label as string,
      url: row.url as string | null,
      username: row.username as string | null,
      hasPassword: Boolean(row.password_encrypted),
      hasNotes: Boolean(row.notes_encrypted),
      updated_at: row.updated_at as string,
    })),
  };
}
