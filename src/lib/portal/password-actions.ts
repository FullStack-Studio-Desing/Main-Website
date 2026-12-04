"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { ActionState } from "@/lib/portal/types";
import { getSession } from "@/lib/portal/session";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { clearTempPassword } from "@/server/vault/temp-passwords";

async function siteOrigin() {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  const fromRequest = (await headers()).get("origin");
  return fromRequest || fromEnv || "http://localhost:3000";
}

/**
 * Emails a reset link. Always answers the same way so the form can't be used to
 * check which emails have portal accounts.
 */
export async function requestPasswordReset(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!isSupabaseConfigured()) return { error: "Supabase is not connected yet." };
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Enter the email you sign in with." };

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${await siteOrigin()}/auth/confirm?next=/reset-password`,
  });
  if (error) {
    console.error("[portal] password reset email failed", error.message);
    if (error.status === 429) return { error: "Too many reset emails. Wait a few minutes and try again." };
  }
  return { notice: `If ${email} has a portal account, a reset link is on its way. Check your inbox and spam folder.` };
}

/** Sets a new password for the signed-in user (the reset link signs them in first). */
export async function updatePassword(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!isSupabaseConfigured()) return { error: "Supabase is not connected yet." };
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (password.length < 8 || password.length > 72) return { error: "Use 8 to 72 characters." };
  if (password !== confirm) return { error: "The two passwords don't match." };

  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { error: "This reset link expired. Request a new one." };

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    console.error("[portal] password update failed", error.message);
    if (/different from the old/i.test(error.message)) return { error: "Choose a password you haven't used here before." };
    if (/weak|pwned|leaked/i.test(error.message)) return { error: "That password is too easy to guess. Try a longer one." };
    return { error: "The password could not be saved. Try again." };
  }
  // Their own password now: the studio's saved temporary one is no longer valid.
  await clearTempPassword(data.user.id).catch(() => undefined);

  // Same landing as signIn.
  const session = await getSession();
  if (session.kind === "ready" && session.profile.role === "admin") redirect("/admin");
  if (session.kind === "ready") redirect("/portal");
  if (session.kind === "schema" || session.kind === "no-profile" || session.kind === "needs-promotion") redirect("/admin");
  redirect("/portal");
}
