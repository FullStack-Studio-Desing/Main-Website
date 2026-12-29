// Studio mailboxes for the admin Email section, and the email-building helpers the composer
// (preview, client side) and the send action (server side) share. Pure: no server-only imports.
import { emailColors, escapeHtml, renderEmail } from "@/server/email/layout";

export type Mailbox = "tech" | "sales" | "info";

export const MAILBOXES: { id: Mailbox; label: string; address: string; name: string; description: string }[] = [
  { id: "tech", label: "Tech", address: "tech@fullstackstudiodesign.com", name: "FullStack Studio Tech", description: "Support and technical" },
  { id: "sales", label: "Sales", address: "sales@fullstackstudiodesign.com", name: "FullStack Studio Sales", description: "Quotes and new projects" },
  { id: "info", label: "Info", address: "info@fullstackstudiodesign.com", name: "FullStack Studio", description: "General" },
];

/** Replies come back through this subdomain (MX → Resend); the root domain stays at Hostinger. */
export const REPLY_DOMAIN = "reply.fullstackstudiodesign.com";

const EMAIL_RE = /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/;

export function isMailbox(value: string): value is Mailbox {
  return value === "tech" || value === "sales" || value === "info";
}

export function mailboxInfo(mailbox: Mailbox) {
  return MAILBOXES.find((item) => item.id === mailbox)!;
}

/** "FullStack Studio Sales <sales@fullstackstudiodesign.com>" */
export function senderFor(mailbox: Mailbox) {
  const info = mailboxInfo(mailbox);
  return `${info.name} <${info.address}>`;
}

/** Thread key carried in the reply address: the first 12 hex characters of the thread id. */
export function threadKey(threadId: string) {
  return threadId.replace(/-/g, "").slice(0, 12).toLowerCase();
}

/** "sales+t0a1b2c3d4e5f@reply.fullstackstudiodesign.com": replies land in the right thread. */
export function replyAddress(mailbox: Mailbox, threadId: string) {
  return `${mailbox}+t${threadKey(threadId)}@${REPLY_DOMAIN}`;
}

/** "Name <a@b.com>" → "a@b.com" (lowercased). */
export function addressOnly(value: string) {
  const match = value.match(/<([^>]+)>/);
  return (match ? match[1] : value).trim().toLowerCase();
}

/** "Name <a@b.com>" → "Name"; null when there is no name. */
export function displayName(value: string) {
  const match = value.match(/^\s*"?([^"<]+?)"?\s*</);
  return match ? match[1].trim() || null : null;
}

/** Inverse of replyAddress; also accepts "Name <x@reply…>" and plain "sales@reply…". Null for any other domain. */
export function parseReplyAddress(address: string): { mailbox: Mailbox; threadKey: string | null } | null {
  const email = addressOnly(address);
  const [local, domain] = email.split("@");
  if (!local || domain !== REPLY_DOMAIN) return null;
  const [box, tag] = local.split("+");
  if (!isMailbox(box)) return null;
  const key = tag?.match(/^t([0-9a-f]{12})$/)?.[1] ?? null;
  return { mailbox: box, threadKey: key };
}

/**
 * Map tech@ / sales@ / info@ (root domain) or the matching reply addresses to a mailbox.
 * Used when Hostinger forwards inbox mail onto the reply subdomain.
 */
export function mailboxFromAddresses(addresses: string[]): Mailbox | null {
  for (const value of addresses) {
    const routed = parseReplyAddress(value);
    if (routed) return routed.mailbox;
    const email = addressOnly(value);
    const match = MAILBOXES.find((box) => box.address === email);
    if (match) return match.id;
  }
  return null;
}

/** Where Hostinger should forward each root mailbox so Resend (and this CRM) receive it. */
export function forwardTarget(mailbox: Mailbox) {
  return `${mailbox}@${REPLY_DOMAIN}`;
}

/** Comma, semicolon, or newline separated addresses → valid, lowercased, deduped. */
export function parseAddressList(input: string) {
  const seen = new Set<string>();
  for (const part of input.split(/[,;\n]+/)) {
    const email = addressOnly(part);
    if (email && EMAIL_RE.test(email)) seen.add(email);
  }
  return [...seen];
}

/** Removes leading "Re:", "Fwd:", "RE:", "FW:" (repeatedly). */
export function stripSubjectPrefixes(subject: string) {
  let value = subject.trim();
  for (;;) {
    const next = value.replace(/^(re|fwd?|aw)\s*:\s*/i, "");
    if (next === value) return value;
    value = next;
  }
}

export type EmailStyle = "plain" | "branded";

export type ComposeInput = {
  style: EmailStyle;
  /** Editor HTML (paragraphs, lists, links, bold/italic). */
  bodyHtml: string;
  headline?: string;
  buttonLabel?: string;
  buttonUrl?: string;
  preheader?: string;
};

const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

/** Inline styles for editor HTML so it reads well in every mail client. */
function styleBody(html: string, color: string) {
  return html
    .replace(/<p>/g, `<p style="margin:0 0 14px;font-family:${FONT};font-size:15px;line-height:1.6;color:${color};">`)
    .replace(/<(ul|ol)>/g, `<$1 style="margin:0 0 14px;padding-left:22px;font-family:${FONT};font-size:15px;line-height:1.6;color:${color};">`)
    .replace(/<li>/g, '<li style="margin:0 0 4px;">')
    .replace(/<a /g, `<a style="color:${emailColors.forest};text-decoration:underline;" `)
    .replace(/<p style="[^"]*"><\/p>/g, "");
}

const ENTITIES: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&nbsp;": " " };

/** Editor HTML → readable plain text for the text/plain part. */
export function htmlToText(html: string) {
  return html
    .replace(/<a [^>]*href="([^"]+)"[^>]*>(.*?)<\/a>/gi, (_, href: string, label: string) => {
      const text = label.replace(/<[^>]+>/g, "");
      return text && text !== href ? `${text} (${href})` : href;
    })
    .replace(/<li[^>]*>/gi, "• ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|li|h[1-6]|div|ul|ol)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (entity) => ENTITIES[entity] ?? entity)
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** The HTML and text parts for a composed email, plain (no branding) or branded (site layout). */
export function buildEmailHtml(input: ComposeInput): { html: string; text: string } {
  const button = input.buttonLabel?.trim() && input.buttonUrl?.trim() ? { label: input.buttonLabel.trim(), url: input.buttonUrl.trim() } : null;
  const bodyText = htmlToText(input.bodyHtml);
  const text = [input.style === "branded" ? input.headline?.trim() : null, bodyText, button ? `${button.label}: ${button.url}` : null]
    .filter(Boolean)
    .join("\n\n");

  if (input.style === "branded") {
    const html = renderEmail({
      preheader: input.preheader?.trim() || bodyText.slice(0, 120),
      title: input.headline?.trim() || "",
      body: styleBody(input.bodyHtml, emailColors.body),
      action: button ?? undefined,
    });
    return { html, text };
  }

  const buttonHtml = button
    ? `<p style="margin:8px 0 14px;"><a href="${escapeHtml(button.url)}" style="font-family:${FONT};font-size:15px;color:${emailColors.forest};">${escapeHtml(button.label)}</a></p>`
    : "";
  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;padding:16px;background:#ffffff;"><div style="max-width:640px;font-family:${FONT};font-size:15px;line-height:1.6;color:#1f2937;">${styleBody(input.bodyHtml, "#1f2937")}${buttonHtml}</div></body></html>`;
  return { html, text };
}
