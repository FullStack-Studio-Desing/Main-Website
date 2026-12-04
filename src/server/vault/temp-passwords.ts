import "server-only";
import { createAdminClient, hasServiceRole } from "@/lib/supabase/admin";
import { decryptSecret, encryptSecret, isVaultConfigured } from "@/server/vault/crypto";

/**
 * Temporary passwords the studio set for client logins, kept encrypted until the person
 * picks their own (updatePassword clears them). Every helper is a quiet no-op when
 * CREDENTIALS_KEY or the table is missing, so logins still work without it.
 */

export const TEMP_PASSWORDS_MIGRATION = "supabase/migrations/20261204170000_portal_temp_passwords.sql";

export type TempPasswordStatus = { createdAt: string; emailedAt: string | null };

const ready = () => hasServiceRole() && isVaultConfigured();

export async function storeTempPassword(input: { userId: string; clientId: string; email: string; password: string }) {
  if (!ready()) return false;
  const res = await createAdminClient()
    .from("portal_temp_passwords")
    .upsert(
      {
        user_id: input.userId,
        client_id: input.clientId,
        email: input.email.toLowerCase(),
        password_encrypted: encryptSecret(input.password),
        created_at: new Date().toISOString(),
        emailed_at: null,
      },
      { onConflict: "user_id" },
    );
  if (res.error) console.error("[temp-passwords] store failed", res.error.message);
  return !res.error;
}

export async function clearTempPassword(userId: string) {
  if (!hasServiceRole()) return;
  await createAdminClient().from("portal_temp_passwords").delete().eq("user_id", userId);
}

export async function markTempPasswordEmailed(userId: string) {
  if (!hasServiceRole()) return;
  await createAdminClient().from("portal_temp_passwords").update({ emailed_at: new Date().toISOString() }).eq("user_id", userId);
}

export async function readTempPassword(userId: string): Promise<{ password: string; createdAt: string } | null> {
  if (!ready()) return null;
  const res = await createAdminClient()
    .from("portal_temp_passwords")
    .select("password_encrypted, created_at")
    .eq("user_id", userId)
    .maybeSingle();
  if (res.error || !res.data) return null;
  try {
    return { password: decryptSecret(res.data.password_encrypted as string), createdAt: res.data.created_at as string };
  } catch {
    return null;
  }
}

/** Which of a client's logins still have a saved temporary password, by email. Null when saving isn't set up. */
export async function listTempPasswords(clientId: string): Promise<Record<string, TempPasswordStatus> | null> {
  if (!ready()) return null;
  const res = await createAdminClient()
    .from("portal_temp_passwords")
    .select("email, created_at, emailed_at")
    .eq("client_id", clientId);
  if (res.error) {
    if (res.error.code !== "42P01" && res.error.code !== "PGRST205") console.error("[temp-passwords] list failed", res.error.message);
    return null;
  }
  return Object.fromEntries(
    (res.data ?? []).map((row) => [row.email as string, { createdAt: row.created_at as string, emailedAt: (row.emailed_at as string | null) ?? null }]),
  );
}
