import "server-only";
import { Resend } from "resend";
import { createAdminClient, hasServiceRole } from "@/lib/supabase/admin";
import { REPLY_DOMAIN, type Mailbox } from "@/lib/email/mailboxes";

/** Admin Email storage (service role only): threads, messages, and the receiving setup. */

export const EMAIL_MIGRATION = "supabase/migrations/20261204220000_admin_email.sql";

export type EmailAttachment = { id: string; filename: string | null; size: number; content_type: string };

export type EmailThread = {
  id: string;
  mailbox: Mailbox;
  subject: string;
  participants: string[];
  client_id: string | null;
  client_name: string | null;
  last_message_at: string;
  last_direction: "in" | "out" | null;
  snippet: string | null;
  unread_count: number;
  archived_at: string | null;
  created_at: string;
};

export type EmailStatus = "sent" | "delivered" | "opened" | "bounced" | "failed" | "complained" | "delayed" | "received";

export type EmailMessage = {
  id: string;
  thread_id: string;
  direction: "in" | "out";
  mailbox: Mailbox | null;
  from_address: string;
  from_name: string | null;
  to_addresses: string[];
  cc_addresses: string[];
  subject: string;
  html: string | null;
  text: string | null;
  style: "plain" | "branded" | null;
  resend_id: string | null;
  message_id: string | null;
  in_reply_to: string | null;
  status: EmailStatus;
  attachments: EmailAttachment[];
  sent_by: string | null;
  created_at: string;
};

export type EmailSettings = {
  reply_domain: string;
  resend_domain_id: string | null;
  webhook_id: string | null;
  webhook_secret: string | null;
};

export type EmailSetupStatus = {
  schema: boolean;
  apiKey: boolean;
  replyDomain: string;
  domain: {
    id: string;
    status: string;
    records: { record?: string; type: string; name: string; value: string; priority?: number; status?: string }[];
  } | null;
  webhook: { id: string } | null;
};

const isSchemaError = (error: { code?: string } | null | undefined) => error?.code === "42P01" || error?.code === "PGRST205";

const THREAD_COLUMNS =
  "id, mailbox, subject, participants, client_id, last_message_at, last_direction, snippet, unread_count, archived_at, created_at, clients(company_name)";

type ThreadRow = Omit<EmailThread, "client_name"> & { clients: { company_name: string } | null };

const toThread = ({ clients, ...row }: ThreadRow): EmailThread => ({ ...row, client_name: clients?.company_name ?? null });

export function resendClient() {
  const key = process.env.RESEND_API_KEY?.trim();
  return key ? new Resend(key) : null;
}

export async function listThreads(opts: {
  view: "inbox" | "sent" | "archived" | "all";
  mailbox?: Mailbox;
  query?: string;
  limit?: number;
}): Promise<{ ok: true; data: EmailThread[] } | { ok: false; reason: "schema" | "error" }> {
  if (!hasServiceRole()) return { ok: false, reason: "error" };
  const db = createAdminClient();
  let query = db.from("email_threads").select(THREAD_COLUMNS).order("last_message_at", { ascending: false }).limit(opts.limit ?? 100);
  if (opts.view === "archived") query = query.not("archived_at", "is", null);
  else if (opts.view !== "all") query = query.is("archived_at", null);
  if (opts.mailbox) query = query.eq("mailbox", opts.mailbox);
  const q = opts.query?.trim().replace(/[,()%*]/g, " ").trim();
  if (q) query = query.or(`subject.ilike.%${q}%,snippet.ilike.%${q}%,participants.cs.{${q.toLowerCase()}}`);
  const res = await query;
  if (res.error) {
    if (isSchemaError(res.error)) return { ok: false, reason: "schema" };
    console.error("[email] list threads failed", res.error.message);
    return { ok: false, reason: "error" };
  }
  let threads = ((res.data ?? []) as unknown as ThreadRow[]).map(toThread);

  if (opts.view === "inbox" || opts.view === "sent") {
    // Which threads have at least one inbound message.
    const ids = threads.map((thread) => thread.id);
    const inbound = new Set<string>();
    if (ids.length) {
      const rows = await db.from("email_messages").select("thread_id").eq("direction", "in").in("thread_id", ids);
      for (const row of rows.data ?? []) inbound.add(row.thread_id as string);
    }
    threads =
      opts.view === "inbox"
        ? threads.filter((thread) => inbound.has(thread.id))
        : threads.filter((thread) => thread.last_direction === "out" || !inbound.has(thread.id));
  }
  return { ok: true, data: threads };
}

export async function getThread(id: string): Promise<{ thread: EmailThread; messages: EmailMessage[] } | null> {
  if (!hasServiceRole()) return null;
  const db = createAdminClient();
  const [thread, messages] = await Promise.all([
    db.from("email_threads").select(THREAD_COLUMNS).eq("id", id).maybeSingle(),
    db.from("email_messages").select("*").eq("thread_id", id).order("created_at"),
  ]);
  if (thread.error || !thread.data) return null;
  return {
    thread: toThread(thread.data as unknown as ThreadRow),
    messages: (messages.data ?? []) as EmailMessage[],
  };
}

export async function unreadEmailCount(): Promise<number> {
  try {
    if (!hasServiceRole()) return 0;
    const res = await createAdminClient().from("email_threads").select("unread_count").is("archived_at", null).gt("unread_count", 0);
    if (res.error) return 0;
    return (res.data ?? []).reduce((sum, row) => sum + Number(row.unread_count ?? 0), 0);
  } catch {
    return 0;
  }
}

/** The single settings row; null when the table is missing or empty. */
export async function getEmailSettings(): Promise<EmailSettings | null> {
  if (!hasServiceRole()) return null;
  const res = await createAdminClient()
    .from("email_settings")
    .select("reply_domain, resend_domain_id, webhook_id, webhook_secret")
    .eq("id", 1)
    .maybeSingle();
  if (res.error || !res.data) return null;
  return res.data as EmailSettings;
}

export async function emailSetupStatus(): Promise<EmailSetupStatus> {
  const resend = resendClient();
  const status: EmailSetupStatus = { schema: true, apiKey: Boolean(resend), replyDomain: REPLY_DOMAIN, domain: null, webhook: null };
  if (!hasServiceRole()) return { ...status, schema: false };
  const settings = await createAdminClient()
    .from("email_settings")
    .select("reply_domain, resend_domain_id, webhook_id, webhook_secret")
    .eq("id", 1)
    .maybeSingle();
  if (settings.error) {
    if (isSchemaError(settings.error)) return { ...status, schema: false };
    return status;
  }
  const row = settings.data as EmailSettings | null;
  if (row?.reply_domain) status.replyDomain = row.reply_domain;
  if (row?.webhook_id && row.webhook_secret) status.webhook = { id: row.webhook_id };
  if (row?.resend_domain_id && resend) {
    const domain = await resend.domains.get(row.resend_domain_id).catch(() => null);
    if (domain?.data) {
      status.domain = {
        id: domain.data.id,
        status: domain.data.status,
        records: (domain.data.records ?? []).map((record) => ({
          record: record.record,
          type: record.type,
          name: record.name,
          value: record.value,
          priority: "priority" in record ? record.priority : undefined,
          status: record.status,
        })),
      };
    } else {
      status.domain = { id: row.resend_domain_id, status: "unknown", records: [] };
    }
  }
  return status;
}

/** The client whose main email, people, or email contacts include any of these addresses. */
export async function matchClientId(addresses: string[]): Promise<string | null> {
  const emails = [...new Set(addresses.map((address) => address.trim().toLowerCase()).filter(Boolean))];
  if (!emails.length || !hasServiceRole()) return null;
  const db = createAdminClient();
  const [clients, people, contacts] = await Promise.all([
    db.from("clients").select("id").in("email", emails).limit(1),
    db.from("client_people").select("client_id").in("email", emails).limit(1),
    db.from("client_contacts").select("client_id").eq("kind", "email").in("value", emails).limit(1),
  ]);
  return (
    (clients.data?.[0]?.id as string | undefined) ??
    (people.data?.[0]?.client_id as string | undefined) ??
    (contacts.data?.[0]?.client_id as string | undefined) ??
    null
  );
}
