import { NextRequest, NextResponse } from "next/server";
import { createAdminClient, hasServiceRole } from "@/lib/supabase/admin";
import {
  addressOnly,
  displayName,
  isMailbox,
  mailboxFromAddresses,
  parseReplyAddress,
  stripSubjectPrefixes,
  threadKey,
  type Mailbox,
} from "@/lib/email/mailboxes";
import { getEmailSettings, matchClientId, resendClient } from "@/server/email/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Resend webhook for the admin Email section: inbound replies (email.received) and delivery
 * status of sent emails. Signed by Resend (Svix headers); the secret is stored by Email → Setup.
 */

type Db = ReturnType<typeof createAdminClient>;

const STATUS_BY_EVENT: Record<string, string> = {
  "email.delivered": "delivered",
  "email.opened": "opened",
  "email.bounced": "bounced",
  "email.failed": "failed",
  "email.complained": "complained",
  "email.delivery_delayed": "delayed",
};

// Later states win; a late "delivered" must not overwrite "opened".
const STATUS_RANK: Record<string, number> = { sent: 0, delayed: 1, delivered: 2, opened: 3, complained: 4, bounced: 4, failed: 4 };

export async function POST(request: NextRequest) {
  if (!hasServiceRole()) return NextResponse.json({ error: "Not configured." }, { status: 503 });
  const resend = resendClient();
  if (!resend) return NextResponse.json({ error: "Not configured." }, { status: 503 });

  const payload = await request.text();
  const settings = await getEmailSettings().catch(() => null);
  const secret = settings?.webhook_secret || process.env.RESEND_WEBHOOK_SECRET?.trim();
  if (!secret) return NextResponse.json({ error: "Webhook secret not set." }, { status: 503 });

  let event: { type: string; data: Record<string, unknown> };
  try {
    event = resend.webhooks.verify({
      payload,
      headers: {
        id: request.headers.get("svix-id") ?? "",
        timestamp: request.headers.get("svix-timestamp") ?? "",
        signature: request.headers.get("svix-signature") ?? "",
      },
      webhookSecret: secret,
    }) as unknown as { type: string; data: Record<string, unknown> };
  } catch {
    return NextResponse.json({ error: "Invalid signature." }, { status: 400 });
  }

  const db = createAdminClient();
  try {
    if (event.type === "email.received") {
      await handleReceived(db, resend, String(event.data.email_id ?? ""));
    } else if (STATUS_BY_EVENT[event.type]) {
      await handleStatus(db, String(event.data.email_id ?? ""), STATUS_BY_EVENT[event.type]);
    }
  } catch (error) {
    console.error("[email/webhook] failed", event.type, error);
    // 500 so Resend retries; handlers are idempotent.
    return NextResponse.json({ error: "Processing failed." }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}

async function handleStatus(db: Db, emailId: string, status: string) {
  if (!emailId) return;
  const row = await db.from("email_messages").select("id, status").eq("resend_id", emailId).eq("direction", "out").maybeSingle();
  if (!row.data) return;
  if ((STATUS_RANK[status] ?? 0) < (STATUS_RANK[row.data.status as string] ?? 0)) return;
  await db.from("email_messages").update({ status }).eq("id", row.data.id);
}

function headerValue(headers: Record<string, string> | null, name: string) {
  if (!headers) return null;
  const key = Object.keys(headers).find((item) => item.toLowerCase() === name.toLowerCase());
  return key ? headers[key] : null;
}

const messageIds = (value: string | null) => (value?.match(/<[^>]+>/g) ?? []).map((id) => id.trim());

async function handleReceived(db: Db, resend: NonNullable<ReturnType<typeof resendClient>>, emailId: string) {
  if (!emailId) return;
  // Resend retries webhooks: skip an email we already stored.
  const seen = await db.from("email_messages").select("id").eq("resend_id", emailId).maybeSingle();
  if (seen.data) return;

  const got = await resend.emails.receiving.get(emailId);
  if (got.error || !got.data) throw new Error(got.error?.message ?? "Could not load the received email.");
  const email = got.data;

  const fromAddress = addressOnly(email.from);
  const fromName = displayName(email.from);
  const recipients = [...(email.received_for ?? []), ...(email.to ?? []), ...(email.cc ?? [])];
  const route = recipients.map(parseReplyAddress).find((item) => item !== null) ?? null;
  // Hostinger forwards (tech@ → tech@reply…) often keep the root address in To while
  // received_for is the reply subdomain — either form should pick the right mailbox.
  const mailbox: Mailbox = route?.mailbox ?? mailboxFromAddresses(recipients) ?? "info";
  const subject = (email.subject || "(no subject)").slice(0, 200);
  const inReplyTo = messageIds(headerValue(email.headers, "In-Reply-To"))[0] ?? null;
  const references = [...messageIds(headerValue(email.headers, "References")), ...(inReplyTo ? [inReplyTo] : [])];

  // 1) Reply address carries the thread key. 2) Message-ID headers. 3) Same subject + sender in 30 days.
  let threadId: string | null = null;
  if (route?.threadKey) {
    // The key is the id's first 12 hex digits ("xxxxxxxx-yyyy-…"): look it up as a uuid range.
    const prefix = `${route.threadKey.slice(0, 8)}-${route.threadKey.slice(8, 12)}`;
    const match = await db
      .from("email_threads")
      .select("id")
      .gte("id", `${prefix}-0000-0000-000000000000`)
      .lte("id", `${prefix}-ffff-ffff-ffffffffffff`)
      .limit(1);
    const id = match.data?.[0]?.id as string | undefined;
    threadId = id && threadKey(id) === route.threadKey ? id : null;
  }
  if (!threadId && references.length) {
    const match = await db.from("email_messages").select("thread_id").in("message_id", references).limit(1);
    threadId = (match.data?.[0]?.thread_id as string | undefined) ?? null;
  }
  if (!threadId) {
    const since = new Date(Date.now() - 30 * 86_400_000).toISOString();
    const recent = await db
      .from("email_threads")
      .select("id, subject")
      .eq("mailbox", mailbox)
      .contains("participants", [fromAddress])
      .gte("last_message_at", since)
      .order("last_message_at", { ascending: false })
      .limit(20);
    const plain = stripSubjectPrefixes(subject).toLowerCase();
    threadId = (recent.data ?? []).find((row) => stripSubjectPrefixes(row.subject as string).toLowerCase() === plain)?.id ?? null;
  }

  const text = email.text ?? null;
  const snippet = (text ?? "").replace(/\s+/g, " ").trim().slice(0, 160) || null;

  type ThreadRow = { id: string; mailbox: string; participants: string[]; client_id: string | null; unread_count: number };
  let found: ThreadRow | null = null;
  if (threadId) {
    const row = await db.from("email_threads").select("id, mailbox, participants, client_id, unread_count").eq("id", threadId).maybeSingle();
    found = (row.data as ThreadRow | null) ?? null;
  }
  let thread: ThreadRow;
  if (found) {
    thread = found;
  } else {
    const clientId = await matchClientId([fromAddress]);
    const created = await db
      .from("email_threads")
      .insert({ mailbox, subject: stripSubjectPrefixes(subject) || subject, participants: [fromAddress], client_id: clientId, last_direction: "in", snippet })
      .select("id, mailbox, participants, client_id, unread_count")
      .single();
    if (created.error || !created.data) throw new Error(created.error?.message ?? "Could not create the thread.");
    thread = { ...(created.data as ThreadRow), unread_count: 0 };
  }

  const inserted = await db.from("email_messages").insert({
    thread_id: thread.id,
    direction: "in",
    mailbox: isMailbox(thread.mailbox) ? thread.mailbox : mailbox,
    from_address: fromAddress,
    from_name: fromName,
    to_addresses: (email.to ?? []).map(addressOnly),
    cc_addresses: (email.cc ?? []).map(addressOnly),
    subject,
    html: email.html,
    text,
    resend_id: emailId,
    message_id: email.message_id || null,
    in_reply_to: inReplyTo,
    status: "received",
    attachments: (email.attachments ?? []).map((item) => ({
      id: item.id,
      filename: item.filename,
      size: item.size,
      content_type: item.content_type,
    })),
  });
  if (inserted.error) {
    // A parallel retry stored it first.
    if (inserted.error.code === "23505") return;
    throw new Error(inserted.error.message);
  }

  const participants = [...new Set([...(thread.participants ?? []), fromAddress])];
  const clientId = thread.client_id ?? (await matchClientId(participants));
  await db
    .from("email_threads")
    .update({
      last_message_at: new Date().toISOString(),
      last_direction: "in",
      snippet,
      participants,
      client_id: clientId,
      unread_count: (thread.unread_count ?? 0) + 1,
      archived_at: null,
    })
    .eq("id", thread.id);

  try {
    await db.rpc("notify_admins", {
      target_client: clientId,
      note_kind: "email",
      note_action: `New email from ${fromName || fromAddress}`,
      note_body: subject,
      note_path: `/admin/email/${thread.id}`,
    });
  } catch (error) {
    console.error("[email/webhook] notify failed", error);
  }
}
