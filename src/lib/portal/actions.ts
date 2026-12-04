"use server";

import { randomBytes } from "crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createAdminClient, hasServiceRole } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { isSchemaError } from "@/lib/portal/errors";
import { todayISO } from "@/lib/portal/format";
import { requireAdmin, getSession } from "@/lib/portal/session";
import type { ActionState, GrantAccessState } from "@/lib/portal/types";
import { siteOrigin } from "@/server/billing/issue-invoice";
import { sendLoginEmail } from "@/server/email/login-mail";
import { markTempPasswordEmailed, readTempPassword, storeTempPassword } from "@/server/vault/temp-passwords";
import {
  isUuid,
  parseClient,
  parseLogin,
  parsePayment,
  parsePaymentStatus,
  parseProject,
  parseReport,
} from "@/lib/portal/validators";

function gateError(session: Awaited<ReturnType<typeof requireAdmin>>): ActionState {
  if (session.kind === "unconfigured") return { error: "Supabase is not connected yet." };
  if (session.kind === "schema") return { error: "Run the portal SQL migration, then try again." };
  if (session.kind === "needs-promotion") {
    return {
      error: "This account is not an admin yet. Add the service role key, or promote the profile in the SQL editor.",
    };
  }
  if (session.kind === "no-profile") {
    return { error: "This login has no profile yet. Run the portal SQL migration." };
  }
  return { error: "The portal is not ready yet." };
}

async function adminContext(): Promise<{ userId: string } | { error: string }> {
  if (!isSupabaseConfigured()) return { error: "Supabase is not connected yet." };
  const session = await requireAdmin();
  if (session.kind !== "ready") {
    const state = gateError(session);
    return { error: state?.error ?? "The portal is not ready yet." };
  }
  return { userId: session.userId };
}

function logFailure(scope: string, message: string | undefined) {
  console.error(`[portal] ${scope}`, message ?? "unknown");
}

function safeDbError(error: { code?: string; message?: string } | null, fallback: string): ActionState {
  if (!error) return { error: fallback };
  logFailure(fallback, error.message);
  if (isSchemaError(error)) return { error: "Run the portal SQL migration, then try again." };
  if (error.code === "23505") return { error: "That record conflicts with one that already exists." };
  return { error: fallback };
}

export async function signIn(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!isSupabaseConfigured()) return { error: "Supabase is not connected yet." };
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "Enter your email and password." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    if (/confirm/i.test(error.message)) {
      return {
        error: "This email is not confirmed yet. In Supabase, confirm the user or create it with auto-confirm on.",
      };
    }
    return { error: "That email and password do not match." };
  }

  const session = await getSession();
  if (session.kind === "ready" && session.profile.role === "admin") redirect("/admin");
  if (session.kind === "ready") redirect("/portal");
  if (
    session.kind === "schema" ||
    session.kind === "no-profile" ||
    session.kind === "needs-promotion"
  ) {
    redirect("/admin");
  }
  redirect("/portal");
}

export async function signOut() {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/login");
}

async function replaceClientRelations(
  clientId: string,
  contacts: {
    kind: "email" | "phone";
    value: string;
    label: string | null;
    sort_order: number;
  }[],
  people: {
    name: string;
    email: string | null;
    phone: string | null;
    role: string;
    sort_order: number;
  }[],
): Promise<ActionState> {
  const supabase = await createClient();
  const { error: wipeContacts } = await supabase
    .from("client_contacts")
    .delete()
    .eq("client_id", clientId);
  if (wipeContacts && !isSchemaError(wipeContacts)) {
    return safeDbError(wipeContacts, "The client contacts could not be saved.");
  }

  const { error: wipePeople } = await supabase
    .from("client_people")
    .delete()
    .eq("client_id", clientId);
  if (wipePeople && !isSchemaError(wipePeople)) {
    return safeDbError(wipePeople, "The client people could not be saved.");
  }

  if (contacts.length > 0) {
    const { error } = await supabase.from("client_contacts").insert(
      contacts.map((contact) => ({ ...contact, client_id: clientId })),
    );
    if (error) {
      if (isSchemaError(error)) {
        return { error: "Run the client contacts SQL migration, then try again." };
      }
      return safeDbError(error, "The client contacts could not be saved.");
    }
  }

  if (people.length > 0) {
    const { error } = await supabase.from("client_people").insert(
      people.map((person) => ({ ...person, client_id: clientId })),
    );
    if (error) {
      if (isSchemaError(error)) {
        return { error: "Run the client contacts SQL migration, then try again." };
      }
      return safeDbError(error, "The client people could not be saved.");
    }
  }

  return null;
}

export async function createClientAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await adminContext();
  if ("error" in gate) return gate;
  const parsed = parseClient(formData);
  if ("error" in parsed) return parsed;

  const supabase = await createClient();
  const { data, error } = await supabase.from("clients").insert(parsed.value).select("id").single();
  if (error || !data) return safeDbError(error, "The client could not be saved.");

  const related = await replaceClientRelations(data.id, parsed.contacts, parsed.people);
  if (related?.error) return related;

  revalidatePath("/admin");
  revalidatePath("/admin/clients");
  redirect(`/admin/clients/${data.id}`);
}

export async function updateClientAction(
  clientId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const gate = await adminContext();
  if ("error" in gate) return gate;
  if (!isUuid(clientId)) return { error: "That client could not be found." };
  const parsed = parseClient(formData);
  if ("error" in parsed) return parsed;

  const supabase = await createClient();
  const { error } = await supabase.from("clients").update(parsed.value).eq("id", clientId);
  if (error) return safeDbError(error, "The client could not be saved.");

  const related = await replaceClientRelations(clientId, parsed.contacts, parsed.people);
  if (related?.error) return related;

  revalidatePath("/admin");
  revalidatePath("/admin/clients");
  revalidatePath(`/admin/clients/${clientId}`);
  revalidatePath("/portal");
  redirect(`/admin/clients/${clientId}`);
}

export async function deleteClient(clientId: string) {
  const gate = await adminContext();
  if ("error" in gate || !isUuid(clientId)) redirect("/admin/clients");
  const supabase = await createClient();
  const { error } = await supabase.from("clients").delete().eq("id", clientId);
  if (error) logFailure("delete client", error.message);
  revalidatePath("/admin");
  revalidatePath("/admin/clients");
  revalidatePath("/admin/payments");
  revalidatePath("/admin/projects");
  redirect("/admin/clients");
}

export async function createPayment(
  clientId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const gate = await adminContext();
  if ("error" in gate) return gate;
  if (!isUuid(clientId)) return { error: "That client could not be found." };
  const parsed = parsePayment(formData);
  if ("error" in parsed) return parsed;

  const paidOn =
    parsed.value.status === "paid" && !parsed.value.paid_on ? todayISO() : parsed.value.paid_on;

  const supabase = await createClient();
  const { error } = await supabase.from("payments").insert({
    ...parsed.value,
    paid_on: paidOn,
    client_id: clientId,
  });
  if (error) return safeDbError(error, "The payment could not be saved.");
  revalidatePath(`/admin/clients/${clientId}`);
  revalidatePath("/admin");
  revalidatePath("/admin/clients");
  revalidatePath("/admin/payments");
  revalidatePath("/portal");
  redirect(`/admin/clients/${clientId}#payments`);
}

export async function createPaymentGlobal(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const clientId = String(formData.get("client_id") ?? "").trim();
  if (!isUuid(clientId)) return { error: "Choose a client for this payment." };
  return createPayment(clientId, _prev, formData);
}

export async function updatePaymentStatus(clientId: string, formData: FormData) {
  const gate = await adminContext();
  if ("error" in gate || !isUuid(clientId)) return;
  const id = String(formData.get("id") ?? "");
  const status = parsePaymentStatus(String(formData.get("status") ?? ""));
  if (!isUuid(id) || !status) return;

  const supabase = await createClient();
  const patch: { status: typeof status; paid_on?: string } = { status };
  if (status === "paid") {
    const existing = await supabase
      .from("payments")
      .select("paid_on")
      .eq("id", id)
      .eq("client_id", clientId)
      .maybeSingle();
    if (existing.data && !existing.data.paid_on) patch.paid_on = todayISO();
  }

  const { error } = await supabase
    .from("payments")
    .update(patch)
    .eq("id", id)
    .eq("client_id", clientId);
  if (error) logFailure("payment status", error.message);
  revalidatePath(`/admin/clients/${clientId}`);
  revalidatePath("/admin/payments");
  revalidatePath("/portal");
}

export async function deletePayment(clientId: string, paymentId: string) {
  const gate = await adminContext();
  if ("error" in gate || !isUuid(clientId) || !isUuid(paymentId)) return;
  const supabase = await createClient();
  const { error } = await supabase
    .from("payments")
    .delete()
    .eq("id", paymentId)
    .eq("client_id", clientId);
  if (error) logFailure("delete payment", error.message);
  revalidatePath(`/admin/clients/${clientId}`);
  revalidatePath("/admin");
  revalidatePath("/admin/clients");
  revalidatePath("/admin/payments");
  revalidatePath("/portal");
}

export async function createProject(
  clientId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const gate = await adminContext();
  if ("error" in gate) return gate;
  if (!isUuid(clientId)) return { error: "That client could not be found." };
  const parsed = parseProject(formData);
  if ("error" in parsed) return parsed;

  const supabase = await createClient();
  const { error } = await supabase.from("projects").insert({
    ...parsed.value,
    client_id: clientId,
  });
  if (error) return safeDbError(error, "The project could not be saved.");
  revalidatePath(`/admin/clients/${clientId}`);
  revalidatePath("/admin");
  revalidatePath("/admin/projects");
  redirect(`/admin/clients/${clientId}#projects`);
}

export async function createProjectGlobal(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const clientId = String(formData.get("client_id") ?? "").trim();
  if (!isUuid(clientId)) return { error: "Choose a client for this project." };
  return createProject(clientId, _prev, formData);
}

export async function updateProject(
  projectId: string,
  clientId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const gate = await adminContext();
  if ("error" in gate) return gate;
  if (!isUuid(projectId) || !isUuid(clientId)) {
    return { error: "That project could not be found." };
  }
  const parsed = parseProject(formData);
  if ("error" in parsed) return parsed;

  const { client_id: _ignored, ...patch } = parsed.value as typeof parsed.value & {
    client_id?: string;
  };

  const supabase = await createClient();
  const { error } = await supabase
    .from("projects")
    .update(patch)
    .eq("id", projectId)
    .eq("client_id", clientId);
  if (error) return safeDbError(error, "The project could not be saved.");
  revalidatePath(`/admin/projects/${projectId}`);
  revalidatePath(`/admin/clients/${clientId}`);
  revalidatePath("/admin/projects");
  return { notice: "Project saved." };
}

export async function deleteProject(clientId: string, projectId: string) {
  const gate = await adminContext();
  if ("error" in gate || !isUuid(clientId) || !isUuid(projectId)) return;
  const supabase = await createClient();
  const { error } = await supabase
    .from("projects")
    .delete()
    .eq("id", projectId)
    .eq("client_id", clientId);
  if (error) logFailure("delete project", error.message);
  revalidatePath(`/admin/clients/${clientId}`);
  revalidatePath("/admin");
  revalidatePath("/admin/projects");
}

export async function deleteProjectAndLeave(clientId: string, projectId: string) {
  await deleteProject(clientId, projectId);
  redirect("/admin/projects");
}

export async function createReport(
  clientId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const gate = await adminContext();
  if ("error" in gate) return gate;
  if (!isUuid(clientId)) return { error: "That client could not be found." };
  const parsed = parseReport(formData);
  if ("error" in parsed) return parsed;

  const supabase = await createClient();
  const { error } = await supabase.from("reports").insert({
    ...parsed.value,
    client_id: clientId,
    created_by: gate.userId,
    published_at: parsed.value.status === "published" ? new Date().toISOString() : null,
  });
  if (error) return safeDbError(error, "The report could not be saved.");
  revalidatePath(`/admin/clients/${clientId}`);
  revalidatePath("/portal");
  redirect(`/admin/clients/${clientId}#reports`);
}

export async function updateReport(
  reportId: string,
  clientId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const gate = await adminContext();
  if ("error" in gate) return gate;
  if (!isUuid(reportId) || !isUuid(clientId)) return { error: "That report could not be found." };
  const parsed = parseReport(formData);
  if ("error" in parsed) return parsed;

  const supabase = await createClient();
  const existing = await supabase
    .from("reports")
    .select("published_at")
    .eq("id", reportId)
    .eq("client_id", clientId)
    .maybeSingle();
  if (existing.error) return safeDbError(existing.error, "The report could not be saved.");
  if (!existing.data) return { error: "That report could not be found." };

  const publishedAt =
    parsed.value.status === "published"
      ? (existing.data.published_at ?? new Date().toISOString())
      : null;

  const { error } = await supabase
    .from("reports")
    .update({ ...parsed.value, published_at: publishedAt })
    .eq("id", reportId)
    .eq("client_id", clientId);
  if (error) return safeDbError(error, "The report could not be saved.");
  revalidatePath(`/admin/reports/${reportId}`);
  revalidatePath(`/admin/clients/${clientId}`);
  revalidatePath("/portal");
  revalidatePath(`/portal/reports/${reportId}`);
  return { notice: parsed.value.status === "published" ? "Report published." : "Draft saved." };
}

export async function deleteReport(reportId: string, clientId: string) {
  const gate = await adminContext();
  if ("error" in gate || !isUuid(reportId) || !isUuid(clientId)) redirect("/admin");
  const supabase = await createClient();
  const { error } = await supabase.from("reports").delete().eq("id", reportId).eq("client_id", clientId);
  if (error) logFailure("delete report", error.message);
  revalidatePath(`/admin/clients/${clientId}`);
  revalidatePath("/portal");
  redirect(`/admin/clients/${clientId}#reports`);
}

function temporaryPassword() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  const bytes = randomBytes(14);
  return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join("");
}

const GRANT_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Creates app logins for several people at once (contacts on the client page), or gives existing
 * logins a new temporary password (`reset`). People change it later with "Forgot password".
 * Missing names on existing logins are filled in either way.
 * Form fields: one `account` per person, JSON `{ email, name, reset? }`.
 */
export async function grantPortalAccess(
  clientId: string,
  _prev: GrantAccessState,
  formData: FormData,
): Promise<GrantAccessState> {
  const gate = await adminContext();
  if ("error" in gate) return { error: gate.error };
  if (!isUuid(clientId)) return { error: "That client could not be found." };
  if (!hasServiceRole()) return { error: "Add SUPABASE_SERVICE_ROLE_KEY before creating client logins." };

  const accounts = new Map<string, { name: string | null; reset: boolean }>();
  for (const entry of formData.getAll("account")) {
    try {
      const parsed = JSON.parse(String(entry)) as { email?: unknown; name?: unknown; reset?: unknown };
      const email = String(parsed.email ?? "").trim().toLowerCase();
      const name = typeof parsed.name === "string" && parsed.name.trim() ? parsed.name.trim().slice(0, 120) : null;
      if (GRANT_EMAIL_RE.test(email) && !accounts.has(email)) accounts.set(email, { name, reset: parsed.reset === true });
    } catch {
      // Ignore malformed rows; the rest still go through.
    }
  }
  if (accounts.size === 0) return { error: "Choose at least one person with an email." };
  if (accounts.size > 50) return { error: "Create up to 50 logins at a time." };

  const admin = createAdminClient();
  const created: { email: string; name: string | null; password: string }[] = [];
  const skipped: { email: string; reason: string }[] = [];

  for (const [email, { name, reset }] of accounts) {
    const existing = await admin.from("profiles").select("id, role, client_id, full_name").eq("email", email).maybeSingle();
    if (existing.error) {
      skipped.push({ email, reason: "Could not be checked." });
      continue;
    }
    if (existing.data?.role === "admin") {
      skipped.push({ email, reason: "Belongs to a studio admin." });
      continue;
    }
    if (existing.data?.client_id === clientId) {
      const fillName = Boolean(name && !existing.data.full_name);
      if (fillName) await admin.from("profiles").update({ full_name: name }).eq("id", existing.data.id);
      if (!reset) {
        skipped.push({ email, reason: fillName ? "Already has access. Name added." : "Already has access." });
        continue;
      }
      const password = temporaryPassword();
      const updated = await admin.auth.admin.updateUserById(existing.data.id, {
        password,
        ...(fillName ? { user_metadata: { full_name: name } } : {}),
      });
      if (updated.error) {
        logFailure("grant access reset", updated.error.message);
        skipped.push({ email, reason: "New password could not be set." });
        continue;
      }
      await storeTempPassword({ userId: existing.data.id, clientId, email, password });
      created.push({ email, name: name ?? existing.data.full_name ?? null, password });
      continue;
    }
    if (existing.data?.client_id) {
      skipped.push({ email, reason: "Linked to another client." });
      continue;
    }

    const password = temporaryPassword();
    let userId = existing.data?.id ?? null;
    if (userId) {
      // A profile without a company (e.g. signed up on their own): link it and give it a fresh password.
      const updated = await admin.auth.admin.updateUserById(userId, { password, email_confirm: true });
      if (updated.error) {
        logFailure("grant access update", updated.error.message);
        skipped.push({ email, reason: "Password could not be set." });
        continue;
      }
    } else {
      const user = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: name ? { full_name: name } : undefined,
      });
      if (user.error || !user.data.user) {
        logFailure("grant access create", user.error?.message);
        skipped.push({ email, reason: /already/i.test(user.error?.message ?? "") ? "A login already exists." : "Login could not be created." });
        continue;
      }
      userId = user.data.user.id;
    }

    const linked = await admin
      .from("profiles")
      .upsert({ id: userId, email, role: "client", client_id: clientId, ...(name ? { full_name: name } : {}) }, { onConflict: "id" });
    if (linked.error) {
      logFailure("grant access link", linked.error.message);
      skipped.push({ email, reason: "Created, but could not be linked to this client." });
      continue;
    }
    await storeTempPassword({ userId, clientId, email, password });
    created.push({ email, name, password });
  }

  revalidatePath(`/admin/clients/${clientId}`);
  return { created, skipped };
}

/** The client's login for `email`, or an error when it belongs to someone else. */
async function clientLogin(
  clientId: string,
  email: string,
): Promise<{ error: string } | { email: string; userId: string; name: string | null; companyName: string }> {
  const address = email.trim().toLowerCase();
  if (!isUuid(clientId) || !GRANT_EMAIL_RE.test(address)) return { error: "That login could not be found." };
  const admin = createAdminClient();
  const [profile, client] = await Promise.all([
    admin.from("profiles").select("id, full_name, client_id").eq("email", address).maybeSingle(),
    admin.from("clients").select("company_name").eq("id", clientId).maybeSingle(),
  ]);
  if (!profile.data || profile.data.client_id !== clientId || !client.data) {
    return { error: "That login doesn't belong to this client." };
  }
  return {
    email: address,
    userId: profile.data.id as string,
    name: (profile.data.full_name as string | null) ?? null,
    companyName: client.data.company_name as string,
  };
}

/** Shows the saved temporary password for one of the client's logins. */
export async function revealPortalPassword(
  clientId: string,
  email: string,
): Promise<{ password: string; createdAt: string } | { error: string }> {
  const gate = await adminContext();
  if ("error" in gate) return { error: gate.error };
  if (!hasServiceRole()) return { error: "Add SUPABASE_SERVICE_ROLE_KEY first." };
  const login = await clientLogin(clientId, email);
  if ("error" in login) return { error: login.error };
  const saved = await readTempPassword(login.userId);
  return saved ?? { error: "No temporary password saved. They may have set their own; send a new one instead." };
}

/**
 * Emails a client login its sign-in link and password: the one passed in, else the saved
 * temporary one. With nothing saved, `reset` issues a new temporary password first;
 * without it the caller is told a reset is needed.
 */
export async function sendPortalLogin(
  clientId: string,
  email: string,
  options: { password?: string; reset?: boolean } = {},
): Promise<{ ok: true; reset: boolean } | { error: string; needsReset?: boolean }> {
  const gate = await adminContext();
  if ("error" in gate) return { error: gate.error };
  if (!hasServiceRole()) return { error: "Add SUPABASE_SERVICE_ROLE_KEY first." };
  const login = await clientLogin(clientId, email);
  if ("error" in login) return { error: login.error };

  let password = options.password && options.password.length <= 200 ? options.password : null;
  password ??= (await readTempPassword(login.userId))?.password ?? null;
  let reset = false;
  if (!password) {
    if (!options.reset) return { error: "No saved password to send.", needsReset: true };
    password = temporaryPassword();
    const updated = await createAdminClient().auth.admin.updateUserById(login.userId, { password });
    if (updated.error) {
      logFailure("send login reset", updated.error.message);
      return { error: "A new password could not be set." };
    }
    await storeTempPassword({ userId: login.userId, clientId, email: login.email, password });
    reset = true;
  }

  const origin = siteOrigin();
  const sent = await sendLoginEmail({
    to: login.email,
    name: login.name,
    companyName: login.companyName,
    password,
    loginUrl: `${origin}/login`,
    resetUrl: `${origin}/forgot-password`,
  });
  if (!sent.ok) return { error: sent.message };
  await markTempPasswordEmailed(login.userId);
  revalidatePath(`/admin/clients/${clientId}`);
  return { ok: true, reset };
}

export async function savePortalLogin(
  clientId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const gate = await adminContext();
  if ("error" in gate) return gate;
  if (!isUuid(clientId)) return { error: "That client could not be found." };
  if (!hasServiceRole()) {
    return { error: "Add SUPABASE_SERVICE_ROLE_KEY before creating a client login." };
  }

  const parsed = parseLogin(formData);
  if ("error" in parsed) return parsed;

  const supabase = await createClient();
  const clientRes = await supabase
    .from("clients")
    .select("contact_name")
    .eq("id", clientId)
    .maybeSingle();
  if (clientRes.error) return safeDbError(clientRes.error, "The login could not be saved.");
  if (!clientRes.data) return { error: "That client could not be found." };

  const admin = createAdminClient();
  const { data: existing, error: existingError } = await admin
    .from("profiles")
    .select("id, role, client_id, email")
    .eq("email", parsed.value.email)
    .maybeSingle();
  if (existingError) return safeDbError(existingError, "The login could not be checked.");
  if (existing?.role === "admin") {
    return { error: "That email belongs to a studio admin. Use a different email for the client." };
  }
  if (existing?.client_id && existing.client_id !== clientId) {
    return { error: "That email is already linked to another client." };
  }

  const generated = !parsed.value.password;
  const password = parsed.value.password ?? temporaryPassword();
  const isUpdate = Boolean(existing?.id);
  const fullName =
    parsed.value.full_name ||
    (!isUpdate ? (clientRes.data.contact_name as string | null) : null);
  let userId = existing?.id ?? null;

  if (!userId) {
    const created = await admin.auth.admin.createUser({
      email: parsed.value.email,
      password,
      email_confirm: true,
      user_metadata: fullName ? { full_name: fullName } : undefined,
    });
    if (created.error || !created.data.user) {
      logFailure("create login", created.error?.message);
      const message = created.error?.message ?? "";
      if (/already/i.test(message)) {
        return { error: "A login already exists for that email." };
      }
      return { error: "The login could not be created." };
    }
    userId = created.data.user.id;
  } else {
    const updatedUser = await admin.auth.admin.updateUserById(userId, {
      password,
      email_confirm: true,
      ...(parsed.value.full_name ? { user_metadata: { full_name: parsed.value.full_name } } : {}),
    });
    if (updatedUser.error) {
      logFailure("update login", updatedUser.error.message);
      return { error: "The password could not be updated." };
    }
  }

  const profilePayload: {
    id: string;
    email: string;
    role: "client";
    client_id: string;
    full_name?: string | null;
  } = {
    id: userId,
    email: parsed.value.email,
    role: "client",
    client_id: clientId,
  };
  if (fullName !== null) profilePayload.full_name = fullName;

  const saved = await admin.from("profiles").upsert(profilePayload, { onConflict: "id" });
  if (saved.error) return safeDbError(saved.error, "The login was created, but it could not be linked.");
  // Kept so the admin can see or re-send it until the person sets their own.
  await storeTempPassword({ userId, clientId, email: parsed.value.email, password });

  revalidatePath(`/admin/clients/${clientId}`);
  return generated
    ? {
        notice: "Login saved. Copy this temporary password or email it.",
        password,
        email: parsed.value.email,
      }
    : { notice: "Login saved. The password you entered is active." };
}

export async function deletePortalLogin(clientId: string, userId: string) {
  const gate = await adminContext();
  if ("error" in gate) return;
  if (!isUuid(clientId) || !isUuid(userId)) return;
  if (!hasServiceRole()) return;

  const admin = createAdminClient();
  const { data: profile, error } = await admin
    .from("profiles")
    .select("id, role, client_id")
    .eq("id", userId)
    .maybeSingle();
  if (error || !profile || profile.role !== "client" || profile.client_id !== clientId) {
    if (error) logFailure("delete login lookup", error.message);
    return;
  }

  const removed = await admin.auth.admin.deleteUser(userId);
  if (removed.error) {
    logFailure("delete login", removed.error.message);
    return;
  }

  revalidatePath(`/admin/clients/${clientId}`);
  redirect(`/admin/clients/${clientId}#access`);
}
