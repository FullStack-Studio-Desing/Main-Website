import { Resend } from "resend";
import { formatUsd } from "@/server/billing/plans";
import { details, emailFrom, escapeHtml, p, renderEmail } from "@/server/email/layout";

/** "Dec 15, 2026" from a YYYY-MM-DD due date. */
function formatDue(value: string) {
  const date = new Date(`${value.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(date);
}

export async function sendInvoiceEmail(input: {
  to: string;
  companyName: string;
  invoiceNumber: string;
  title: string;
  amount: number;
  billingType: "one_time" | "recurring";
  portalUrl: string;
  /** Public /pay/<token> link. When set and not charged, the email leads with a Pay button. */
  payUrl?: string | null;
  dueOn?: string | null;
  charged: boolean;
}): Promise<{ ok: true } | { ok: false; message: string }> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = emailFrom();
  if (!apiKey) {
    return { ok: false, message: "Add RESEND_API_KEY before sending invoices by email." };
  }

  const amountLabel = `${formatUsd(input.amount)} USD`;
  const kind = input.billingType === "recurring" ? "Recurring" : "One-time";
  const subject = input.charged
    ? `Payment received · ${input.invoiceNumber}`
    : `Invoice ${input.invoiceNumber} from FullStack Studio`;
  const headline = input.charged
    ? "We charged the card on file."
    : "Your invoice is ready.";
  const payUrl = !input.charged && input.payUrl ? input.payUrl : null;
  const bodyLine = input.charged
    ? `${amountLabel} was charged to the payment method on file for ${escapeHtml(input.companyName)}.`
    : payUrl
      ? `Review invoice ${escapeHtml(input.invoiceNumber)} and pay securely by card. No login needed.`
      : `Open your portal to review invoice ${escapeHtml(input.invoiceNumber)} and keep a card on file for future charges.`;
  const dueLine = input.dueOn && !input.charged ? `Due ${formatDue(input.dueOn)}` : "";

  const resend = new Resend(apiKey);
  const { error } = await resend.emails.send({
    from,
    to: [input.to],
    subject,
    html: renderEmail({
      preheader: input.charged ? `${amountLabel} charged for ${input.invoiceNumber}.` : `${input.invoiceNumber} · ${amountLabel}${dueLine ? ` · ${dueLine}` : ""}`,
      eyebrow: input.charged ? "Payment received" : "Invoice",
      title: headline,
      body:
        details([
          ["Invoice", input.invoiceNumber],
          ["For", input.title],
          ["Billing", kind],
          ["Amount", amountLabel],
          ["Due", input.dueOn && !input.charged ? formatDue(input.dueOn) : null],
        ]) + p(bodyLine),
      action: payUrl ? { label: `Pay invoice · ${amountLabel}`, url: payUrl } : { label: "Open client portal", url: input.portalUrl },
      secondary: payUrl ? { label: "Open client portal", url: input.portalUrl } : undefined,
    }),
    text: [
      headline,
      input.title,
      `${input.invoiceNumber} · ${kind} · ${amountLabel}`,
      dueLine,
      bodyLine.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&"),
      payUrl ? `Pay invoice: ${payUrl}` : "",
      `Client portal: ${input.portalUrl}`,
    ]
      .filter(Boolean)
      .join("\n"),
  });

  if (error) {
    console.error("[invoice] email failed", error.message);
    return { ok: false, message: "The invoice email could not be sent." };
  }
  return { ok: true };
}
