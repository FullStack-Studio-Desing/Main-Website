// Branded HTML shell for every email the site sends (Resend and Gmail).
// Email clients ignore <style> blocks and CSS variables, so everything is inline and table-based.
// Colors mirror the --color-* brand tokens in src/app/globals.css.

export const emailColors = {
  forest: "#122314",
  ink: "#273f2b",
  moss: "#3e5b43",
  neon: "#68ef3f",
  mint: "#e7f9dd",
  paper: "#f2f5eb",
  body: "#30322a",
  muted: "#7e8371",
  rule: "#d9deca",
  white: "#ffffff",
};

const c = emailColors;
const font = "Geist, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const SITE = "https://fullstackstudiodesign.com";
// White wordmark with the neon mark on a transparent background; sits on the forest header.
// Hosted on the public "mainwebsite" R2 bucket so emails don't depend on the site being up.
const LOGO = "https://pub-95a4793aaea94b2b99d642e24003ffe5.r2.dev/brand/fullstack-studio-logo.png";

export function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Every email the site sends through Resend comes from this one address. */
export const SYSTEM_SENDER = "FullStack Studio <system@fullstackstudiodesign.com>";

export function emailFrom() {
  return SYSTEM_SENDER;
}

/** A plain paragraph. Pass escaped HTML. */
export function p(html: string) {
  return `<p style="margin:0 0 16px;font-family:${font};font-size:15px;line-height:1.6;color:${c.body};">${html}</p>`;
}

/** Quoted message text (ticket replies, descriptions). Escapes and keeps line breaks. */
export function quote(text: string) {
  return `<div style="margin:0 0 20px;padding:16px 18px;background:${c.paper};border-left:3px solid ${c.neon};border-radius:8px;font-family:${font};font-size:14px;line-height:1.65;color:${c.body};white-space:pre-line;">${escapeHtml(text)}</div>`;
}

/** Label / value rows, e.g. invoice number, amount, due date. Values are escaped. */
export function details(rows: [label: string, value: string | null | undefined][]) {
  const body = rows
    .filter(([, value]) => value)
    .map(
      ([label, value], index) => `
        <tr>
          <td style="padding:11px 0;${index ? `border-top:1px solid ${c.rule};` : ""}font-family:${font};font-size:13px;color:${c.muted};width:38%;vertical-align:top;">${escapeHtml(label)}</td>
          <td style="padding:11px 0;${index ? `border-top:1px solid ${c.rule};` : ""}font-family:${font};font-size:14px;font-weight:600;color:${c.forest};text-align:right;">${escapeHtml(value!)}</td>
        </tr>`,
    )
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 22px;border-collapse:collapse;">${body}</table>`;
}

/** Bulleted list. Items are escaped. */
export function list(items: string[]) {
  return `<ul style="margin:0 0 18px;padding-left:20px;font-family:${font};font-size:15px;line-height:1.7;color:${c.body};">${items
    .map((item) => `<li>${escapeHtml(item)}</li>`)
    .join("")}</ul>`;
}

function button(label: string, url: string) {
  // Table button so Outlook keeps the padding and rounded fill.
  return `
    <table role="presentation" cellpadding="0" cellspacing="0" style="margin:6px 0 22px;">
      <tr>
        <td style="border-radius:999px;background:${c.neon};">
          <a href="${escapeHtml(url)}" style="display:inline-block;padding:13px 26px;font-family:${font};font-size:15px;font-weight:700;color:${c.forest};text-decoration:none;border-radius:999px;">${escapeHtml(label)}</a>
        </td>
      </tr>
    </table>`;
}

export type EmailContent = {
  /** Inbox preview text. */
  preheader: string;
  /** Small uppercase label above the title, e.g. "Invoice" or "Support". */
  eyebrow?: string;
  title: string;
  /** Body HTML built with p(), quote(), details(), list(). */
  body: string;
  action?: { label: string; url: string };
  /** Quieter text link under the button. */
  secondary?: { label: string; url: string };
  /** Who the email is for: clients get the studio sign-off, the studio gets a CRM footer. */
  audience?: "client" | "studio";
};

export function renderEmail(content: EmailContent) {
  const studio = content.audience === "studio";
  const footer = studio
    ? "Sent by the FullStack Studio CRM."
    : `FullStack Studio Design · Websites, apps, marketing, and CRMs.<br><a href="mailto:info@fullstackstudiodesign.com" style="color:${c.muted};">info@fullstackstudiodesign.com</a> · <a href="${SITE}" style="color:${c.muted};">fullstackstudiodesign.com</a>`;

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light only">
<title>${escapeHtml(content.title)}</title>
</head>
<body style="margin:0;padding:0;background:${c.paper};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(content.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${c.paper};">
  <tr>
    <td align="center" style="padding:32px 16px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;">
        <tr>
          <td style="background:${c.forest};border-radius:18px 18px 0 0;padding:24px 32px;">
            <a href="${SITE}"><img src="${LOGO}" width="170" height="32" alt="FullStack Studio Design" style="display:block;border:0;width:170px;height:auto;"></a>
          </td>
        </tr>
        <tr>
          <td style="background:${c.white};border-radius:0 0 18px 18px;padding:34px 32px 26px;border:1px solid ${c.rule};border-top:0;">
            ${content.eyebrow ? `<p style="margin:0 0 10px;font-family:${font};font-size:12px;font-weight:700;letter-spacing:1.6px;text-transform:uppercase;color:${c.moss};">${escapeHtml(content.eyebrow)}</p>` : ""}
            <h1 style="margin:0 0 18px;font-family:${font};font-size:24px;line-height:1.3;font-weight:700;letter-spacing:-0.3px;color:${c.forest};">${escapeHtml(content.title)}</h1>
            ${content.body}
            ${content.action ? button(content.action.label, content.action.url) : ""}
            ${content.secondary ? `<p style="margin:0 0 8px;font-family:${font};font-size:14px;"><a href="${escapeHtml(content.secondary.url)}" style="color:${c.moss};font-weight:600;">${escapeHtml(content.secondary.label)}</a></p>` : ""}
            ${studio ? "" : `<p style="margin:22px 0 0;padding-top:18px;border-top:1px solid ${c.rule};font-family:${font};font-size:14px;line-height:1.6;color:${c.body};">The FullStack Studio team</p>`}
          </td>
        </tr>
        <tr>
          <td align="center" style="padding:22px 24px 0;font-family:${font};font-size:12px;line-height:1.7;color:${c.muted};">${footer}</td>
        </tr>
      </table>
    </td>
  </tr>
</table>
</body>
</html>`;
}
