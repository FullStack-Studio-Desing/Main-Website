import { Resend } from "resend";
import { details, emailFrom, escapeHtml, list, p, quote, renderEmail, type EmailContent } from "@/server/email/layout";

function excerpt(text: string, max = 300) {
  const trimmed = text.replace(/\s+/g, " ").trim();
  return trimmed.length <= max ? trimmed : `${trimmed.slice(0, max - 1)}…`;
}

function siteOrigin() {
  return (
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
    "http://localhost:3000"
  );
}

function supportInbox(): string[] {
  const raw = process.env.SUPPORT_NOTIFY_EMAIL?.trim() || process.env.PORTAL_ADMIN_EMAILS?.trim() || "";
  return raw
    .split(",")
    .map((e) => e.trim())
    .filter(Boolean);
}

const lastSent = new Map<string, number>();
const COOLDOWN_MS = 5 * 60 * 1000;

function shouldSend(key: string) {
  const now = Date.now();
  const prev = lastSent.get(key) ?? 0;
  if (now - prev < COOLDOWN_MS) return false;
  lastSent.set(key, now);
  return true;
}

async function sendMail(input: {
  to: string[];
  subject: string;
  email: EmailContent;
  text: string;
  cooldownKey: string;
}): Promise<void> {
  if (!input.to.length) return;
  if (!shouldSend(input.cooldownKey)) return;

  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    console.warn("[ticket-mail] RESEND_API_KEY missing");
    return;
  }

  const resend = new Resend(apiKey);
  const { error } = await resend.emails.send({
    from: emailFrom(),
    to: input.to,
    subject: input.subject,
    html: renderEmail(input.email),
    text: input.text,
  });
  if (error) console.warn("[ticket-mail]", error.message);
}

export async function notifyStudioNewTicket(input: {
  number: string;
  companyName: string;
  title: string;
  description: string;
}) {
  const url = `${siteOrigin()}/admin/tickets/${encodeURIComponent(input.number)}`;
  await sendMail({
    to: supportInbox(),
    cooldownKey: `studio:new:${input.number}`,
    subject: `New ticket ${input.number} from ${input.companyName}: ${input.title}`,
    email: {
      audience: "studio",
      preheader: `${input.companyName}: ${input.title}`,
      eyebrow: `New ticket · ${input.number}`,
      title: input.title,
      body: p(`<strong>${escapeHtml(input.companyName)}</strong> opened ${escapeHtml(input.number)}.`) + quote(excerpt(input.description)),
      action: { label: "Open in CRM", url },
    },
    text: `New ${input.number}: ${input.title}\n${excerpt(input.description)}\n${url}`,
  });
}

export async function notifyStudioClientReply(input: {
  number: string;
  companyName: string;
  body: string;
}) {
  const url = `${siteOrigin()}/admin/tickets/${encodeURIComponent(input.number)}`;
  await sendMail({
    to: supportInbox(),
    cooldownKey: `studio:reply:${input.number}`,
    subject: `${input.companyName} replied on ${input.number}`,
    email: {
      audience: "studio",
      preheader: excerpt(input.body, 120),
      eyebrow: `Client reply · ${input.number}`,
      title: `${input.companyName} replied`,
      body: quote(excerpt(input.body)),
      action: { label: "Open in CRM", url },
    },
    text: `${input.companyName} replied on ${input.number}\n${excerpt(input.body)}\n${url}`,
  });
}

export async function notifyClientStudioReply(input: {
  number: string;
  to: string[];
  projectName: string | null;
  body: string;
  /** Set when the same reply also resolved or closed the ticket. */
  status?: "resolved" | "closed" | null;
}) {
  const url = `${siteOrigin()}/portal/tickets/${encodeURIComponent(input.number)}`;
  const suffix = input.status ? ` · ${statusLabel[input.status]}` : "";
  await sendMail({
    to: input.to,
    cooldownKey: `client:reply:${input.number}`,
    subject: `The studio replied on ${input.number}${suffix}`,
    email: {
      preheader: excerpt(input.body, 120),
      eyebrow: `Support · ${input.number}${suffix}`,
      title: "You have a new reply",
      body:
        p(`There is a new reply on ${escapeHtml(input.number)}${input.projectName ? ` (${escapeHtml(input.projectName)})` : ""}.`) +
        quote(excerpt(input.body)),
      action: { label: "View ticket", url },
    },
    text: `Reply on ${input.number}\n${excerpt(input.body)}\n${url}`,
  });
}

const statusLabel = {
  awaiting_client: "Waiting on you",
  resolved: "Resolved",
  closed: "Closed",
} as const;

export async function notifyClientTicketReceived(input: {
  number: string;
  to: string[];
  title: string;
}) {
  const url = `${siteOrigin()}/portal/tickets/${encodeURIComponent(input.number)}`;
  await sendMail({
    to: input.to,
    cooldownKey: `client:received:${input.number}`,
    subject: `We received ${input.number}: ${input.title}`,
    email: {
      preheader: "We'll reply in the portal within one business day.",
      eyebrow: `Support · ${input.number}`,
      title: "We received your ticket",
      body:
        details([
          ["Ticket", input.number],
          ["Subject", input.title],
        ]) + p("Thanks. We reply in the portal within one business day, and you'll get an email when we do."),
      action: { label: "View ticket", url },
    },
    text: `We received ${input.number}: ${input.title}\n${url}`,
  });
}

export async function notifyClientStatusChange(input: {
  number: string;
  to: string[];
  status: keyof typeof statusLabel;
}) {
  const url = `${siteOrigin()}/portal/tickets/${encodeURIComponent(input.number)}`;
  const lines = {
    awaiting_client: "The studio needs something from you to keep going.",
    resolved: "This ticket is marked resolved. Reopen it from the portal within 14 days if you need more help.",
    closed: "This ticket is closed. Open a new ticket from the portal if you need anything else.",
  } as const;
  const titles = {
    awaiting_client: "We need your input",
    resolved: "Your ticket is resolved",
    closed: "Your ticket is closed",
  } as const;
  await sendMail({
    to: input.to,
    cooldownKey: `client:status:${input.number}:${input.status}`,
    subject: `${input.number} · ${statusLabel[input.status]}`,
    email: {
      preheader: lines[input.status],
      eyebrow: `Support · ${input.number}`,
      title: titles[input.status],
      body: p(escapeHtml(lines[input.status])),
      action: { label: input.status === "awaiting_client" ? "Reply in the portal" : "View ticket", url },
    },
    text: `${input.number}: ${lines[input.status]}\n${url}`,
  });
}

export async function notifyStudioClientResolved(input: {
  number: string;
  companyName: string;
}) {
  const url = `${siteOrigin()}/admin/tickets/${encodeURIComponent(input.number)}`;
  await sendMail({
    to: supportInbox(),
    cooldownKey: `studio:resolved:${input.number}`,
    subject: `${input.companyName} resolved ${input.number}`,
    email: {
      audience: "studio",
      preheader: `${input.companyName} marked ${input.number} resolved.`,
      eyebrow: `Resolved · ${input.number}`,
      title: `${input.companyName} resolved a ticket`,
      body: p(`${escapeHtml(input.companyName)} marked ${escapeHtml(input.number)} resolved.`),
      action: { label: "Open in CRM", url },
    },
    text: `${input.companyName} resolved ${input.number}\n${url}`,
  });
}

export async function notifyStudioClientReopened(input: {
  number: string;
  companyName: string;
}) {
  const url = `${siteOrigin()}/admin/tickets/${encodeURIComponent(input.number)}`;
  await sendMail({
    to: supportInbox(),
    cooldownKey: `studio:reopened:${input.number}`,
    subject: `${input.companyName} reopened ${input.number}`,
    email: {
      audience: "studio",
      preheader: `${input.companyName} reopened ${input.number}.`,
      eyebrow: `Reopened · ${input.number}`,
      title: `${input.companyName} reopened a ticket`,
      body: p(`${escapeHtml(input.companyName)} reopened ${escapeHtml(input.number)}.`),
      action: { label: "Open in CRM", url },
    },
    text: `${input.companyName} reopened ${input.number}\n${url}`,
  });
}

/**
 * Client did something on a project (uploaded files, accepted a contract,
 * gave feedback on an update). Looks up names with the service role.
 */
export async function notifyStudioProjectActivity(input: {
  clientId: string;
  projectId: string;
  /** e.g. "accepted Site SOW" — follows the company name in the subject. */
  summary: string;
  body?: string | null;
  tab: "contracts" | "updates";
  cooldownKey: string;
}) {
  const { createAdminClient, hasServiceRole } = await import("@/lib/supabase/admin");
  let company = "A client";
  let project = "a project";
  if (hasServiceRole()) {
    const db = createAdminClient();
    const [clientRes, projectRes] = await Promise.all([
      db.from("clients").select("company_name").eq("id", input.clientId).maybeSingle(),
      db.from("projects").select("name").eq("id", input.projectId).maybeSingle(),
    ]);
    company = (clientRes.data?.company_name as string | undefined) ?? company;
    project = (projectRes.data?.name as string | undefined) ?? project;
  }
  const url = `${siteOrigin()}/admin/projects/${input.projectId}#${input.tab}`;
  const body = input.body ? excerpt(input.body) : "";
  await sendMail({
    to: supportInbox(),
    cooldownKey: `studio:project:${input.cooldownKey}`,
    subject: `${company} ${input.summary} on ${project}`,
    email: {
      audience: "studio",
      preheader: `${company} ${input.summary} on ${project}.`,
      eyebrow: `Project · ${project}`,
      title: `${company} ${input.summary}`,
      body: p(`<strong>${escapeHtml(company)}</strong> ${escapeHtml(input.summary)} on ${escapeHtml(project)}.`) + (body ? quote(body) : ""),
      action: { label: "Open in CRM", url },
    },
    text: `${company} ${input.summary} on ${project}\n${body}\n${url}`,
  });
}

function meetingTime(iso: string, timeZone?: string | null) {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: timeZone || "America/New_York",
    timeZoneName: "short",
  }).format(new Date(iso));
}

export async function notifyStudioMeetingRequest(input: {
  companyName: string;
  requester: string;
  title: string;
  description?: string | null;
  durationMinutes: number;
  slots: string[];
  timeZone?: string | null;
}) {
  const url = `${siteOrigin()}/admin#meeting-requests`;
  const slots = input.slots.map((slot) => meetingTime(slot, input.timeZone));
  await sendMail({
    to: supportInbox(),
    cooldownKey: `studio:meeting:${input.companyName}:${input.title}`,
    subject: `${input.companyName} requested a meeting: ${input.title}`,
    email: {
      audience: "studio",
      preheader: `${input.requester} at ${input.companyName} wants ${input.durationMinutes} minutes.`,
      eyebrow: "Meeting request",
      title: input.title,
      body:
        p(`<strong>${escapeHtml(input.requester)}</strong> at ${escapeHtml(input.companyName)} requested a ${input.durationMinutes}-minute meeting.`) +
        (input.description ? quote(excerpt(input.description)) : "") +
        p("Times that work for them:") +
        list(slots),
      action: { label: "Approve or decline in the CRM", url },
    },
    text: `${input.companyName} requested a meeting: ${input.title}\n${slots.join("\n")}\n${url}`,
  });
}

export async function notifyClientMeetingDecision(input: {
  to: string[];
  title: string;
  approved: boolean;
  start?: string | null;
  timeZone?: string | null;
  meetLink?: string | null;
  reason?: string | null;
}) {
  const url = `${siteOrigin()}/portal/meetings`;
  const when = input.start ? meetingTime(input.start, input.timeZone) : "";
  const subject = input.approved
    ? `Meeting confirmed: ${input.title} · ${when}`
    : `Meeting request update: ${input.title}`;
  const email: EmailContent = input.approved
    ? {
        preheader: `${input.title} · ${when}`,
        eyebrow: "Meeting confirmed",
        title: "You're on the calendar",
        body:
          details([
            ["Meeting", input.title],
            ["When", when],
          ]) + p("A calendar invite is on its way."),
        action: input.meetLink ? { label: "Join with Google Meet", url: input.meetLink } : { label: "Open your meetings", url },
        secondary: input.meetLink ? { label: "Open your meetings", url } : undefined,
      }
    : {
        preheader: `We couldn't make ${input.title} work at those times.`,
        eyebrow: "Meeting request",
        title: "Let's find another time",
        body:
          p(`We couldn't make <strong>${escapeHtml(input.title)}</strong> work at the times you suggested.`) +
          (input.reason ? quote(excerpt(input.reason)) : "") +
          p("You can send a new request with other times from your portal."),
        action: { label: "Suggest new times", url },
      };
  await sendMail({
    to: input.to,
    cooldownKey: `client:meeting:${input.title}:${input.approved}:${input.start ?? ""}`,
    subject,
    email,
    text: `${subject}\n${input.meetLink ?? ""}\n${input.reason ?? ""}\n${url}`,
  });
}

export async function notifyStudioAccountDeleted(input: {
  email: string;
  fullName?: string | null;
  companyName?: string | null;
}) {
  const who = input.fullName?.trim() || input.email;
  const company = input.companyName?.trim() || "No company linked";
  await sendMail({
    to: supportInbox(),
    cooldownKey: `studio:account-deleted:${input.email}`,
    subject: `${who} deleted their app login`,
    email: {
      audience: "studio",
      preheader: `${input.email} deleted their login from the iPhone app.`,
      eyebrow: "Login deleted",
      title: `${who} deleted their login`,
      body:
        p(`<strong>${escapeHtml(input.email)}</strong> deleted their login from the iPhone app.`) +
        details([
          ["Company", company],
        ]) +
        p("The company record, projects, tickets, invoices and payments were kept."),
    },
    text: `${input.email} (${company}) deleted their login from the iPhone app. Company records were kept.`,
  });
}
