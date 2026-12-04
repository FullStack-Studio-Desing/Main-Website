// Preview data for the Email section when Supabase isn't connected (dev only, like the other sample files).
import { buildEmailHtml } from "@/lib/email/mailboxes";
import type { MessageView, ThreadView } from "@/components/studio/email/types";

const hoursAgo = (hours: number) => new Date(Date.now() - hours * 3_600_000).toISOString();

export const sampleEmailThreads: ThreadView[] = [
  {
    id: "sample-email-1",
    mailbox: "sales",
    subject: "Quote for the new booking site",
    participants: ["lena@northwind.example"],
    client_id: "sample-northwind",
    client_name: "Northwind Supply",
    last_message_at: hoursAgo(1),
    last_direction: "in",
    snippet: "Thanks for the proposal! Could we start the second week of January? We'd also like to add online payments.",
    unread_count: 1,
    archived_at: null,
  },
  {
    id: "sample-email-2",
    mailbox: "tech",
    subject: "DNS change for the new domain",
    participants: ["ops@brightdental.example"],
    client_id: null,
    last_message_at: hoursAgo(26),
    last_direction: "out",
    snippet: "We pointed the A record to the new server. It can take up to an hour to update everywhere.",
    unread_count: 0,
    archived_at: null,
  },
  {
    id: "sample-email-3",
    mailbox: "info",
    subject: "Partnership inquiry",
    participants: ["hello@agency.example"],
    client_id: null,
    last_message_at: hoursAgo(72),
    last_direction: "in",
    snippet: "Hi! We're a design agency in Monterrey looking for a development partner for 2027.",
    unread_count: 0,
    archived_at: null,
  },
];

const sent = buildEmailHtml({
  style: "branded",
  headline: "Your booking site proposal",
  bodyHtml:
    "<p>Hi Lena,</p><p>Here is the proposal for the new booking site. It includes:</p><ul><li>Online booking with reminders</li><li>Admin calendar</li><li>Launch in 6 weeks</li></ul><p>Let us know if you have questions.</p>",
  buttonLabel: "View proposal",
  buttonUrl: "https://fullstackstudiodesign.com",
});

export const sampleEmailMessages: MessageView[] = [
  {
    id: "sample-msg-1",
    direction: "out",
    mailbox: "sales",
    from_address: "sales@fullstackstudiodesign.com",
    from_name: "FullStack Studio Sales",
    to_addresses: ["lena@northwind.example"],
    cc_addresses: [],
    subject: "Quote for the new booking site",
    html: sent.html,
    text: sent.text,
    style: "branded",
    status: "opened",
    attachments: [],
    created_at: hoursAgo(28),
  },
  {
    id: "sample-msg-2",
    direction: "in",
    mailbox: "sales",
    from_address: "lena@northwind.example",
    from_name: "Lena Ortiz",
    to_addresses: ["sales+tsample@reply.fullstackstudiodesign.com"],
    cc_addresses: [],
    subject: "Re: Quote for the new booking site",
    html: '<div style="font-family:Arial,sans-serif;font-size:14px;color:#222"><p>Thanks for the proposal!</p><p>Could we start the second week of January? We\'d also like to add online payments.</p><p>Lena</p><blockquote style="border-left:2px solid #ccc;margin:12px 0;padding-left:12px;color:#666">On Dec 3, FullStack Studio Sales wrote: Here is the proposal…</blockquote></div>',
    text: "Thanks for the proposal!",
    style: null,
    status: "received",
    attachments: [{ id: "sample-att-1", filename: "requirements.pdf", size: 182_000, content_type: "application/pdf" }],
    created_at: hoursAgo(1),
  },
];
