"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient, hasServiceRole } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/portal/session";
import type { ActionState } from "@/lib/portal/types";
import { isUuid } from "@/lib/portal/validators";
import { decryptSecret, encryptSecret, isVaultConfigured } from "@/server/vault/crypto";
import { CREDENTIALS_MIGRATION } from "@/server/vault/credentials";

// Every action re-checks the admin session: the table is service-role only, so this is the gate.
async function adminUser(): Promise<{ userId: string } | { error: string }> {
  const session = await requireAdmin();
  if (session.kind !== "ready") return { error: "Only studio admins can manage project logins." };
  if (!hasServiceRole()) return { error: "Add SUPABASE_SERVICE_ROLE_KEY to manage project logins." };
  if (!isVaultConfigured()) return { error: "Add CREDENTIALS_KEY to the server environment first." };
  return { userId: session.userId };
}

const field = (formData: FormData, name: string, max: number) => String(formData.get(name) ?? "").trim().slice(0, max);

function normalizeUrl(value: string) {
  if (!value) return null;
  return /^[a-z][a-z0-9+.-]*:\/\//i.test(value) ? value : `https://${value}`;
}

/** Add a login (credentialId null) or edit one. A blank password or notes field keeps what is saved. */
export async function saveProjectCredential(
  projectId: string,
  credentialId: string | null,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const gate = await adminUser();
  if ("error" in gate) return gate;
  if (!isUuid(projectId) || (credentialId && !isUuid(credentialId))) return { error: "That project could not be found." };

  const label = field(formData, "label", 120);
  const url = normalizeUrl(field(formData, "url", 500));
  const username = field(formData, "username", 200) || null;
  const password = String(formData.get("password") ?? "").slice(0, 1000);
  const notes = String(formData.get("notes") ?? "").trim().slice(0, 4000);
  const clearNotes = formData.get("clear_notes") === "on";
  if (!label) return { error: "Give this login a name, like “WordPress admin” or “GoDaddy”." };
  if (!credentialId && !password && !username) return { error: "Enter at least a username or a password." };

  const db = createAdminClient();
  const project = await db.from("projects").select("id, client_id").eq("id", projectId).maybeSingle();
  if (project.error || !project.data) return { error: "That project could not be found." };

  const row: Record<string, unknown> = { label, url, username, updated_by: gate.userId };
  if (password) row.password_encrypted = encryptSecret(password);
  if (notes) row.notes_encrypted = encryptSecret(notes);
  else if (clearNotes) row.notes_encrypted = null;

  const saved = credentialId
    ? await db.from("project_credentials").update(row).eq("id", credentialId).eq("project_id", projectId)
    : await db
        .from("project_credentials")
        .insert({ ...row, project_id: projectId, client_id: project.data.client_id, created_by: gate.userId });
  if (saved.error) {
    if (saved.error.code === "42P01" || saved.error.code === "PGRST205") return { error: `Run ${CREDENTIALS_MIGRATION} in Supabase first.` };
    console.error("[vault] save failed", saved.error.message);
    return { error: "The login could not be saved." };
  }
  revalidatePath(`/admin/projects/${projectId}`);
  return { notice: credentialId ? "Login updated." : "Login saved." };
}

export async function deleteProjectCredential(projectId: string, credentialId: string, _formData?: FormData) {
  const gate = await adminUser();
  if ("error" in gate || !isUuid(projectId) || !isUuid(credentialId)) return;
  await createAdminClient().from("project_credentials").delete().eq("id", credentialId).eq("project_id", projectId);
  revalidatePath(`/admin/projects/${projectId}`);
}

/** Decrypts one login's password and notes for the admin who asked. Never cached in the page. */
export async function revealProjectCredential(
  projectId: string,
  credentialId: string,
): Promise<{ password: string | null; notes: string | null } | { error: string }> {
  const gate = await adminUser();
  if ("error" in gate) return gate;
  if (!isUuid(projectId) || !isUuid(credentialId)) return { error: "That login could not be found." };
  const res = await createAdminClient()
    .from("project_credentials")
    .select("password_encrypted, notes_encrypted")
    .eq("id", credentialId)
    .eq("project_id", projectId)
    .maybeSingle();
  if (res.error || !res.data) return { error: "That login could not be found." };
  try {
    return {
      password: res.data.password_encrypted ? decryptSecret(res.data.password_encrypted as string) : null,
      notes: res.data.notes_encrypted ? decryptSecret(res.data.notes_encrypted as string) : null,
    };
  } catch (error) {
    return { error: (error as Error).message };
  }
}
