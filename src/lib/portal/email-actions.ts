"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createAdminClient, hasServiceRole } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/portal/session";
import type { ActionState } from "@/lib/portal/types";
import { isUuid } from "@/lib/portal/validators";
import {
  REPLY_DOMAIN,
  buildEmailHtml,
  htmlToText,
  isMailbox,
  parseAddressList,
  replyAddress,
  senderFor,
  mailboxInfo,
  type EmailStyle,
} from "@/lib/email/mailboxes";
import { EMAIL_MIGRATION, getEmailSettings, matchClientId, resendClient } from "@/server/email/store";

const WEBHOOK_EVENTS = [
  "email.received",
  "email.delivered",
  "email.bounced",
  "email.opened",
  "email.failed",
  "email.complained",
  "email.delivery_delayed",
] as const;

// Every action re-checks the admin session: the email tables are service-role only.
async function adminUser(): Promise<{ userId: string } | { error: string }> {
  const session = await requireAdmin();
  if (session.kind !== "ready") return { error: "Only studio admins can use Email." };
  if (!hasServiceRole()) return { error: "Add SUPABASE_SERVICE_ROLE_KEY to use Email." };
  return { userId: session.userId };
}

const isSchemaError = (error: { code?: string } | null | undefined) => error?.code === "42P01" || error?.code === "PGRST205";

/** Public origin for the webhook; a local dev URL would be unreachable for Resend, so use production then. */
function siteOrigin() {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, "");
  return fromEnv && !/localhost|127\.0\.0\.1/.test(fromEnv) ? fromEnv : "https://fullstackstudiodesign.com";
}

function revalidateEmail(threadId?: string) {
  revalidatePath("/admin/email");
  if (threadId) revalidatePath(`/admin/email/${threadId}`);
  revalidatePath("/admin", "layout");
}

/** Send a new email (creates a thread) or reply inside a thread (`thread_id`). */
export async function sendEmail(_prev: ActionState, formData: FormData): Promise<ActionState & { threadId?: string }> {
  const gate = await adminUser();
  if ("error" in gate) return gate;
  const resend = resendClient();
  if (!resend) return { error: "Add RESEND_API_KEY on the server to send email." };

  const mailbox = String(formData.get("mailbox") ?? "");
  const to = parseAddressList(String(formData.get("to") ?? ""));
  const cc = parseAddressList(String(formData.get("cc") ?? "")).filter((address) => !to.includes(address));
  const styleRaw = String(formData.get("style") ?? "plain");
  const style: EmailStyle = styleRaw === "branded" ? "branded" : "plain";
  const bodyHtml = String(formData.get("body_html") ?? "").slice(0, 200_000);
  const headline = String(formData.get("headline") ?? "").trim().slice(0, 140);
  const buttonLabel = String(formData.get("button_label") ?? "").trim().slice(0, 60);
  const buttonUrl = String(formData.get("button_url") ?? "").trim().slice(0, 500);
  const threadIdRaw = String(formData.get("thread_id") ?? "").trim();
  let subject = String(formData.get("subject") ?? "").trim().slice(0, 200);

  if (!isMailbox(mailbox)) return { error: "Choose who the email is from: Tech, Sales, or Info." };
  if (!to.length) return { error: "Add at least one valid recipient email." };
  if (to.length + cc.length > 50) return { error: "Send to 50 people or fewer at a time." };
  if (!htmlToText(bodyHtml)) return { error: "Write the email before sending." };
  if (buttonLabel && !/^https?:\/\/\S+$/i.test(buttonUrl)) return { error: "The button link must start with http:// or https://." };
  if (threadIdRaw && !isUuid(threadIdRaw)) return { error: "That conversation could not be found." };

  const db = createAdminClient();
  let threadId = threadIdRaw || null;
  let isNew = false;
  let threadParticipants: string[] = [];
  let threadClient: string | null = null;
  const headers: Record<string, string> = {};

  if (threadId) {
    const thread = await db.from("email_threads").select("id, subject, participants, client_id").eq("id", threadId).maybeSingle();
    if (thread.error) {
      if (isSchemaError(thread.error)) return { error: `Run ${EMAIL_MIGRATION} in Supabase first.` };
      return { error: "That conversation could not be loaded." };
    }
    if (!thread.data) return { error: "That conversation could not be found." };
    threadParticipants = (thread.data.participants as string[]) ?? [];
    threadClient = (thread.data.client_id as string | null) ?? null;
    if (!subject) subject = /^re:/i.test(thread.data.subject as string) ? (thread.data.subject as string) : `Re: ${thread.data.subject as string}`;
    // Thread in the recipient's mail client: reply to the newest message that has a Message-ID.
    const last = await db
      .from("email_messages")
      .select("message_id")
      .eq("thread_id", threadId)
      .not("message_id", "is", null)
      .order("created_at", { ascending: false })
      .limit(10);
    const ids = (last.data ?? []).map((row) => row.message_id as string).filter(Boolean);
    if (ids.length) {
      headers["In-Reply-To"] = ids[0];
      headers.References = [...ids].reverse().join(" ");
    }
  } else {
    if (!subject) return { error: "Add a subject." };
    const clientId = await matchClientId([...to, ...cc]);
    const created = await db
      .from("email_threads")
      .insert({ mailbox, subject, participants: [...to, ...cc], client_id: clientId, last_direction: "out", snippet: htmlToText(bodyHtml).slice(0, 160) })
      .select("id")
      .single();
    if (created.error || !created.data) {
      if (isSchemaError(created.error)) return { error: `Run ${EMAIL_MIGRATION} in Supabase first.` };
      return { error: "The email could not be saved." };
    }
    threadId = created.data.id as string;
    isNew = true;
  }

  const { html, text } = buildEmailHtml({ style, bodyHtml, headline, buttonLabel, buttonUrl });
  const sent = await resend.emails.send({
    from: senderFor(mailbox),
    to,
    cc: cc.length ? cc : undefined,
    replyTo: replyAddress(mailbox, threadId),
    subject,
    html,
    text,
    headers: Object.keys(headers).length ? headers : undefined,
    tags: [{ name: "mailbox", value: mailbox }],
  });
  if (sent.error || !sent.data) {
    if (isNew) await db.from("email_threads").delete().eq("id", threadId);
    return { error: `Resend did not send it: ${sent.error?.message ?? "unknown error"}` };
  }

  const now = new Date().toISOString();
  const info = mailboxInfo(mailbox);
  await db.from("email_messages").insert({
    thread_id: threadId,
    direction: "out",
    mailbox,
    from_address: info.address,
    from_name: info.name,
    to_addresses: to,
    cc_addresses: cc,
    subject,
    html,
    text,
    style,
    resend_id: sent.data.id,
    in_reply_to: headers["In-Reply-To"] ?? null,
    status: "sent",
    sent_by: gate.userId,
  });

  if (!isNew) {
    const participants = [...new Set([...threadParticipants, ...to, ...cc])];
    await db
      .from("email_threads")
      .update({
        last_message_at: now,
        last_direction: "out",
        snippet: htmlToText(bodyHtml).slice(0, 160),
        participants,
        client_id: threadClient ?? (await matchClientId(participants)),
      })
      .eq("id", threadId);
    revalidateEmail(threadId);
    return { notice: "Sent.", threadId };
  }

  revalidateEmail(threadId);
  redirect(`/admin/email/${threadId}`);
}

export async function markThreadRead(threadId: string) {
  const gate = await adminUser();
  if ("error" in gate || !isUuid(threadId)) return;
  await createAdminClient().from("email_threads").update({ unread_count: 0 }).eq("id", threadId).gt("unread_count", 0);
  revalidatePath("/admin/email");
  revalidatePath("/admin", "layout");
}

export async function setThreadArchived(threadId: string, archived: boolean, _formData?: FormData) {
  const gate = await adminUser();
  if ("error" in gate || !isUuid(threadId)) return;
  await createAdminClient()
    .from("email_threads")
    .update({ archived_at: archived ? new Date().toISOString() : null, ...(archived ? { unread_count: 0 } : {}) })
    .eq("id", threadId);
  revalidateEmail(threadId);
}

export async function deleteThread(threadId: string, _formData?: FormData) {
  const gate = await adminUser();
  if ("error" in gate || !isUuid(threadId)) return;
  await createAdminClient().from("email_threads").delete().eq("id", threadId);
  revalidateEmail();
  redirect("/admin/email");
}

/**
 * Creates (or reuses) the receiving domain and the webhook in Resend, and stores their ids and
 * the webhook signing secret. The DNS records to add show on the setup page.
 */
export async function setupEmailReceiving(_prev: ActionState, _formData: FormData): Promise<ActionState> {
  const gate = await adminUser();
  if ("error" in gate) return gate;
  const resend = resendClient();
  if (!resend) return { error: "Add RESEND_API_KEY on the server first." };
  const db = createAdminClient();
  const existing = await db.from("email_settings").select("resend_domain_id, webhook_id, webhook_secret").eq("id", 1).maybeSingle();
  if (existing.error && isSchemaError(existing.error)) return { error: `Run ${EMAIL_MIGRATION} in Supabase first.` };

  // Domain: reuse by name, else create with receiving on.
  let domainId = (existing.data?.resend_domain_id as string | null) ?? null;
  if (!domainId) {
    const list = await resend.domains.list();
    domainId = list.data?.data.find((domain) => domain.name === REPLY_DOMAIN)?.id ?? null;
  }
  if (!domainId) {
    const created = await resend.domains.create({ name: REPLY_DOMAIN, capabilities: { receiving: "enabled", sending: "disabled" } });
    if (created.error || !created.data) return { error: `Resend could not add ${REPLY_DOMAIN}: ${created.error?.message ?? "unknown error"}` };
    domainId = created.data.id;
  } else {
    // Make sure receiving is on for a domain that already existed.
    await resend.domains.update({ id: domainId, capabilities: { receiving: "enabled" } }).catch(() => null);
  }

  // Webhook: reuse ours if we still have its secret; otherwise replace any webhook on the same endpoint.
  const endpoint = `${siteOrigin()}/api/email/webhook`;
  let webhookId = (existing.data?.webhook_id as string | null) ?? null;
  let webhookSecret = (existing.data?.webhook_secret as string | null) ?? null;
  if (webhookId && webhookSecret) {
    const current = await resend.webhooks.get(webhookId);
    if (current.error || !current.data || current.data.endpoint !== endpoint) {
      webhookId = null;
      webhookSecret = null;
    }
  }
  if (!webhookId || !webhookSecret) {
    const list = await resend.webhooks.list();
    for (const hook of list.data?.data ?? []) {
      if (hook.endpoint === endpoint) await resend.webhooks.remove(hook.id);
    }
    const created = await resend.webhooks.create({ endpoint, events: [...WEBHOOK_EVENTS] });
    if (created.error || !created.data) return { error: `Resend could not add the webhook: ${created.error?.message ?? "unknown error"}` };
    webhookId = created.data.id;
    webhookSecret = created.data.signing_secret;
  }

  const saved = await db
    .from("email_settings")
    .upsert({ id: 1, reply_domain: REPLY_DOMAIN, resend_domain_id: domainId, webhook_id: webhookId, webhook_secret: webhookSecret }, { onConflict: "id" });
  if (saved.error) return { error: "Receiving was set up in Resend, but the settings could not be saved." };
  revalidatePath("/admin/email/setup");
  revalidatePath("/admin/email");
  return { notice: `Receiving is set up. Add the DNS records below for ${REPLY_DOMAIN}, then check DNS.` };
}

export async function verifyEmailDomain(_prev?: ActionState, _formData?: FormData): Promise<ActionState> {
  const gate = await adminUser();
  if ("error" in gate) return gate;
  const resend = resendClient();
  if (!resend) return { error: "Add RESEND_API_KEY on the server first." };
  const settings = await getEmailSettings();
  if (!settings?.resend_domain_id) return { error: "Set up receiving first." };
  const verified = await resend.domains.verify(settings.resend_domain_id);
  if (verified.error) return { error: `Resend could not check DNS: ${verified.error.message}` };
  const domain = await resend.domains.get(settings.resend_domain_id);
  revalidatePath("/admin/email/setup");
  const status = domain.data?.status ?? "pending";
  return status === "verified"
    ? { notice: `${REPLY_DOMAIN} is verified. Replies will arrive in Email.` }
    : { notice: `DNS check started (status: ${status}). DNS changes can take a few minutes to an hour.` };
}

/** A fresh, short-lived download link for an inbound attachment. */
export async function getInboundAttachmentUrl(messageId: string, attachmentId: string): Promise<{ url: string } | { error: string }> {
  const gate = await adminUser();
  if ("error" in gate) return gate;
  if (!isUuid(messageId)) return { error: "That attachment could not be found." };
  const resend = resendClient();
  if (!resend) return { error: "Add RESEND_API_KEY on the server first." };
  const message = await createAdminClient()
    .from("email_messages")
    .select("resend_id, direction, attachments")
    .eq("id", messageId)
    .maybeSingle();
  const attachments = (message.data?.attachments as { id: string }[] | undefined) ?? [];
  if (!message.data?.resend_id || message.data.direction !== "in" || !attachments.some((item) => item.id === attachmentId)) {
    return { error: "That attachment could not be found." };
  }
  const result = await resend.emails.receiving.attachments.get({ emailId: message.data.resend_id as string, id: attachmentId });
  if (result.error || !result.data) return { error: result.error?.message ?? "The attachment could not be loaded." };
  return { url: result.data.download_url };
}
