// What the Email UI reads from a thread and its messages. Structural, so the store's row types
// (src/server/email/store.ts) and the preview samples both fit.
import type { Mailbox } from "@/lib/email/mailboxes";

export type ThreadView = {
  id: string;
  mailbox: Mailbox | string;
  subject: string;
  participants: string[];
  client_id: string | null;
  client_name?: string | null;
  last_message_at: string;
  last_direction: "in" | "out" | string | null;
  snippet: string | null;
  unread_count: number;
  archived_at: string | null;
};

export type InboundAttachmentView = { id: string; filename: string | null; size: number; content_type: string };

export type MessageView = {
  id: string;
  direction: "in" | "out" | string;
  mailbox: Mailbox | string | null;
  from_address: string;
  from_name: string | null;
  to_addresses: string[];
  cc_addresses: string[];
  subject: string;
  html: string | null;
  text: string | null;
  style: "plain" | "branded" | string | null;
  status: string;
  attachments: InboundAttachmentView[] | unknown;
  created_at: string;
};

export type EmailView = "inbox" | "sent" | "archived" | "all";

export const EMAIL_VIEWS: { id: EmailView; label: string }[] = [
  { id: "inbox", label: "Inbox" },
  { id: "sent", label: "Sent" },
  { id: "archived", label: "Archived" },
  { id: "all", label: "All" },
];

export function isEmailView(value: string | undefined): value is EmailView {
  return value === "inbox" || value === "sent" || value === "archived" || value === "all";
}

/** Inbound attachments from the jsonb column, tolerating anything unexpected. */
export function attachmentList(value: unknown): InboundAttachmentView[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (item): item is InboundAttachmentView => Boolean(item) && typeof item === "object" && typeof (item as { id?: unknown }).id === "string",
  );
}
