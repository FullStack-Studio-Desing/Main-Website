# FSSD Admin Email - Technical Specification

**Author:** Diego
**Date:** 2026-12-04
**Project Level:** 1
**Change Type:** New feature (brownfield)
**Development Context:** Admin wants an Email section in the CRM to send and receive email through Resend, choosing the sender (tech, sales, info), writing plain or branded emails.

---

## Context

### Decisions (from the user)

- Send from `tech@`, `sales@`, `info@fullstackstudiodesign.com` (root domain already verified in Resend for sending).
- Receive through a **reply subdomain**: outgoing mail sets `Reply-To` to `<mailbox>+t<thread>@reply.fullstackstudiodesign.com`. That subdomain's MX points to Resend. The root domain MX stays at Hostinger, so existing mailboxes keep working.
- Two writing styles: **Plain** (simple HTML + text, like a normal email) and **Branded** (the site's `renderEmail` layout with optional headline and button).

### Verified against the installed SDK (`resend` 6.38.1, `node_modules/resend/dist/index.d.mts`)

| Need | API |
|---|---|
| Send | `resend.emails.send({ from, to, cc, bcc, replyTo: string \| string[], subject, html, text, headers: Record<string,string>, tags })` → `{ data: { id } }` |
| Inbound webhook event | `email.received`, `data: { email_id, created_at, from, to[], cc[], bcc[], received_for[], message_id, subject, attachments[] }` (no body) |
| Full inbound email | `resend.emails.receiving.get(email_id)` → `{ id, from, to[], cc, reply_to, received_for[], subject, html, text, headers: Record<string,string> \| null, message_id, attachments: { id, filename, size, content_type, content_id, content_disposition }[] }` |
| Inbound attachment | `resend.emails.receiving.attachments.get({ emailId, id })` → `{ data: { download_url, expires_at, filename, content_type, size } }` (short-lived URL: fetch on demand) |
| Verify webhook | `resend.webhooks.verify({ payload: rawBody, headers: { id: svix-id, timestamp: svix-timestamp, signature: svix-signature }, webhookSecret })` → event, throws if invalid |
| Create webhook | `resend.webhooks.create({ endpoint, events })` → `{ data: { id, signing_secret } }` |
| Receiving domain | `resend.domains.create({ name, capabilities: { receiving: "enabled", sending: "disabled" } })` → `{ data: { id, status, records[] } }`; `resend.domains.get(id)`, `resend.domains.verify(id)` |
| Delivery events | `email.delivered`, `email.bounced`, `email.opened`, `email.failed`, `email.complained`, `email.delivery_delayed` with `data.email_id` |

### Codebase patterns to follow

- Admin pages: `requireAdmin()` from `@/lib/portal/session`, `Blocked`/`PreviewNote`/`QueryError` from `@/components/studio/Blocked`, `PageIntro` from `@/components/studio/ui`. See `src/app/admin/tickets/page.tsx`.
- Server actions: `"use server"` files in `src/lib/portal/*-actions.ts`, admin gate via `requireAdmin()` (`session.kind === "ready"`, `session.userId`), return `ActionState` (`@/lib/portal/types`), `revalidatePath`.
- Service-role tables: `createAdminClient()` from `@/lib/supabase/admin`, tables have RLS on, `revoke all ... from anon, authenticated`, no policies (see `supabase/migrations/20261204150000_project_credentials.sql`). `public.set_updated_at()` trigger function.
- Admin notifications + iPhone push: `select public.notify_admins(target_client uuid, note_kind text, note_action text, note_body text, note_path text)` (service role, `db.rpc("notify_admins", {...})`). Creates a bell row per admin and pushes.
- Email HTML: `renderEmail`, `p`, `escapeHtml`, `emailColors` from `@/server/email/layout` (pure module, no `server-only`, safe to import in client components for preview).
- Nav: `src/app/admin/layout.tsx` nav array (`StudioNavItem`), icons keyed in `navIcons` in `src/components/studio/shell.tsx`; badges set in the layout map (see Support badge).
- UI kit: `src/components/studio/ui.tsx` (`SectionCard`, `EmptyState`, `ToneIcon`, `StatusBadge`, `Field`, `Alert`, `PageIntro`), `src/components/studio/home.tsx` (`ListCard`, `ListRow`), `HashTabs`, `FormDialog`, `SubmitButton`, `ConfirmForm`.
- Migrations are applied with `npx -y supabase@latest db query --remote --yes -f <file>` (never `db push`).

---

## Data model

Migration: `supabase/migrations/20261204220000_admin_email.sql` (service role only).

```sql
email_settings (id smallint pk default 1 check (id = 1),
  reply_domain text not null default 'reply.fullstackstudiodesign.com',
  resend_domain_id text, webhook_id text, webhook_secret text,
  updated_at timestamptz default now())

email_threads (id uuid pk, mailbox text check in ('tech','sales','info'),
  subject text not null, participants text[] not null default '{}',   -- external addresses, lowercased
  client_id uuid null references clients on delete set null,           -- matched from participants
  last_message_at timestamptz not null default now(),
  last_direction text check in ('in','out'), snippet text,
  unread_count int not null default 0, archived_at timestamptz,
  created_at timestamptz default now())
  index (archived_at, last_message_at desc), index (client_id)

email_messages (id uuid pk, thread_id uuid not null references email_threads on delete cascade,
  direction text check in ('in','out'), mailbox text,
  from_address text not null, from_name text, to_addresses text[] not null, cc_addresses text[] not null default '{}',
  subject text not null, html text, text text,
  style text check (style is null or style in ('plain','branded')),     -- outgoing only
  resend_id text unique,           -- Resend email id (sent) or email_id (received)
  message_id text,                 -- RFC Message-ID (inbound), for threading
  in_reply_to text,
  status text not null,            -- out: sent|delivered|opened|bounced|failed|complained|delayed ; in: received
  attachments jsonb not null default '[]',   -- inbound: [{id, filename, size, content_type}]
  sent_by uuid null references profiles on delete set null,
  created_at timestamptz default now())
  index (thread_id, created_at), index (message_id)
```

## Shared module (pure, client-safe): `src/lib/email/mailboxes.ts`

```ts
export type Mailbox = "tech" | "sales" | "info";
export const MAILBOXES: { id: Mailbox; label: string; address: string; name: string; description: string }[];
//   tech  → tech@fullstackstudiodesign.com  "FullStack Studio Tech"   "Support and technical"
//   sales → sales@…                         "FullStack Studio Sales"  "Quotes and new projects"
//   info  → info@…                          "FullStack Studio"        "General"
export const REPLY_DOMAIN = "reply.fullstackstudiodesign.com";
export function isMailbox(value: string): value is Mailbox;
export function senderFor(mailbox: Mailbox): string;            // "FullStack Studio Sales <sales@fullstackstudiodesign.com>"
export function replyAddress(mailbox: Mailbox, threadId: string): string; // "sales+t<first 12 hex of uuid, no dashes>@reply.…"
export function parseReplyAddress(address: string): { mailbox: Mailbox; threadKey: string | null } | null; // inverse; accepts "Name <x@y>"
export function parseAddressList(input: string): string[];      // comma/semicolon/newline separated, lowercased, validated, deduped
export function addressOnly(value: string): string;              // "Name <a@b.com>" → "a@b.com"
export function displayName(value: string): string | null;       // "Name <a@b.com>" → "Name"
export function stripSubjectPrefixes(subject: string): string;   // removes leading Re:/Fwd:/RE:/FW: repeatedly
export type EmailStyle = "plain" | "branded";
export type ComposeInput = { style: EmailStyle; bodyHtml: string; headline?: string; buttonLabel?: string; buttonUrl?: string; preheader?: string };
export function buildEmailHtml(input: ComposeInput): { html: string; text: string };
//   plain:   minimal HTML wrapper (system font, 15px, max-width 640, no branding) around bodyHtml
//   branded: renderEmail({ preheader, title: headline || "", body: bodyHtml (paragraph styles applied), action: button if both set })
//   text: bodyHtml converted to readable plain text (block tags → newlines, <a href> → "text (url)", entities decoded)
```

## Server (backend agent)

1. `src/server/email/store.ts` (`import "server-only"`), service role:
   - `export type EmailThread`, `export type EmailMessage` (row types; attachments typed).
   - `listThreads(opts: { view: "inbox" | "sent" | "archived" | "all"; mailbox?: Mailbox; query?: string; limit?: number }): Promise<{ ok: true; data: EmailThread[] } | { ok: false; reason: "schema" | "error" }>`
     - inbox = not archived and has at least one inbound message; sent = not archived and last_direction='out' or no inbound; archived = archived_at not null.
   - `getThread(id: string): Promise<{ thread: EmailThread; messages: EmailMessage[] } | null>`
   - `unreadEmailCount(): Promise<number>` (sum unread_count where not archived; 0 on any error).
   - `getEmailSettings()` / `emailSetupStatus(): Promise<EmailSetupStatus>` where
     `EmailSetupStatus = { schema: boolean; apiKey: boolean; replyDomain: string; domain: { id: string; status: string; records: { record?: string; type: string; name: string; value: string; priority?: number; status?: string }[] } | null; webhook: { id: string } | null }`
   - `matchClientId(addresses: string[]): Promise<string | null>` (clients.email, client_people.email, client_contacts value).
2. `src/lib/portal/email-actions.ts` (`"use server"`), every action re-checks admin:
   - `sendEmail(_prev: ActionState, formData: FormData): Promise<ActionState & { threadId?: string }>`
     fields: `mailbox`, `to`, `cc`, `subject`, `style`, `body_html`, `headline`, `button_label`, `button_url`, `thread_id` (optional, reply).
     New: creates thread, sends, inserts message, `redirect(/admin/email/<id>)`. Reply: subject defaults to `Re: <thread subject>`, sets `In-Reply-To`/`References` from the latest inbound `message_id`, `replyTo = replyAddress(mailbox, threadId)`, updates thread (last_message_at, last_direction='out', snippet, participants union), returns `{ notice: "Sent." }` and revalidates.
     Validation: valid mailbox, ≥1 valid `to`, subject (new), non-empty body, button URL must be http(s) when label set.
   - `markThreadRead(threadId)` (unread_count=0), `setThreadArchived(threadId, archived: boolean)`, `deleteThread(threadId)`.
   - `setupEmailReceiving(_prev, _form): Promise<ActionState>`: needs `RESEND_API_KEY`; creates (or reuses existing by name via `domains.list`) the receiving domain with `capabilities: { receiving: "enabled", sending: "disabled" }`, creates webhook `${NEXT_PUBLIC_SITE_URL}/api/email/webhook` with events `["email.received","email.delivered","email.bounced","email.opened","email.failed","email.complained","email.delivery_delayed"]` (reuse existing webhook with same endpoint if found; if found without stored secret, delete & recreate), stores ids + `signing_secret` in `email_settings`.
   - `verifyEmailDomain()`: `domains.verify(id)` then return status.
   - `getInboundAttachmentUrl(messageId: string, attachmentId: string): Promise<{ url: string } | { error: string }>` (fresh download_url).
3. `src/app/api/email/webhook/route.ts` (`runtime = "nodejs"`, `dynamic = "force-dynamic"`): raw body, verify with secret from `email_settings` (fallback `process.env.RESEND_WEBHOOK_SECRET`); 400 on bad signature.
   - `email.received`: dedupe by `resend_id = email_id`; `receiving.get`; mailbox + thread from `received_for`/`to` via `parseReplyAddress` (thread key = first 12 hex of id → `select id from email_threads where replace(id::text,'-','') like key||'%'`), else `In-Reply-To`/`References` header vs `email_messages.message_id`, else same mailbox + same stripped subject + participant within 30 days, else new thread (mailbox from local part, default `info`). Insert message (`status: 'received'`, html, text, headers' message id, attachments meta), bump thread (unread_count+1, last_direction 'in', snippet ≤160 chars from text, participants union, client_id if null → matchClientId). Then `notify_admins(client_id, 'email', 'New email from <name or address>', subject, '/admin/email/<threadId>')` (wrapped in try/catch).
   - delivery events: update `email_messages.status` where `resend_id = data.email_id` and direction out (don't downgrade `opened` to `delivered`).
   - Always 200 for handled/ignored events after verification.
4. Migration file above; apply with the CLI command; verify tables exist.

## UI (frontend agent)

- Nav: add `{ href: "/admin/email", label: "Email", icon: "mail" }` after Support in `src/app/admin/layout.tsx`, `mail: Mail` in `navIcons` (`shell.tsx`), badge from `unreadEmailCount()`.
- `/admin/email` (`src/app/admin/email/page.tsx`): `PageIntro` "Email" + actions "Compose" (link `/admin/email/new`) and "Setup" (link `/admin/email/setup`). Setup banner when receiving isn't ready. View tabs Inbox / Sent / Archived / All via `?view=` links, mailbox chips All / Tech / Sales / Info via `?mailbox=`, search `?q=`. Thread list rows (ListRow style): unread dot + bold, participant name/address, subject, snippet, mailbox chip, client name, relative time. Empty states per view.
- `/admin/email/[id]` (`page.tsx`): back link, subject, mailbox chip, client link, Archive/Unarchive + Delete (ConfirmForm). Messages oldest→newest: inbound = sender, to, time, HTML rendered in a sandboxed `<iframe sandbox="" srcDoc>` that auto-sizes (client component `EmailHtmlFrame`; never inject inbound HTML into the page), attachments as buttons that call `getInboundAttachmentUrl` and open the URL; outbound = "Sent from Sales", style badge, delivery status badge. Reply composer at the bottom (same `EmailComposer` with `threadId`, mailbox preset to the thread's mailbox, to = thread participants). Calls `markThreadRead` on open (server side in the page is fine).
- `/admin/email/new` (`page.tsx`): full composer; prefill from `?to=&subject=&mailbox=`.
- `/admin/email/setup` (`page.tsx`): steps with status: 1) API key present, 2) "Set up receiving" button (`setupEmailReceiving`), 3) DNS records table (type, name, value, priority, status) with copy buttons + note "add these at Hostinger DNS for reply.fullstackstudiodesign.com" + "Check DNS" (`verifyEmailDomain`), 4) webhook connected. Explain that sending from tech/sales/info already works.
- `EmailComposer` client component (`src/components/studio/email/EmailComposer.tsx`): From = segmented control of `MAILBOXES` (label + address), To, Cc (toggle), Subject, Style = Plain | Branded segmented; Branded shows Headline + optional Button label/URL. Editor: Tiptap (`@tiptap/react`, `@tiptap/starter-kit`, `@tiptap/extension-link`; install with npm) with toolbar Bold, Italic, Bullet list, Numbered list, Link, Undo/Redo; min height 220px; styled to match inputs. Live preview toggle/side panel rendering `buildEmailHtml(...)` in a sandboxed iframe. Submit via `useActionState(sendEmail)`, hidden inputs for body_html etc. Pending state, error/notice `Alert`. Mobile friendly.
- Keep visual style consistent with the rest of the admin (rounded-[20px] cards, ToneIcon, existing tokens). Light + dark mode.

## Acceptance criteria

1. Admin can send a new email from Tech, Sales or Info, plain or branded, to one or more recipients (with Cc); it appears in Sent with a delivery status that updates via webhook.
2. Recipient replies land in the Inbox under the same thread (via reply address), with unread count in the nav and an admin notification + push.
3. Admin can reply inside a thread; the reply threads in the recipient's mail client (In-Reply-To/References).
4. Inbound HTML never runs scripts or touches the admin page (sandboxed iframe).
5. Setup page creates the receiving domain + webhook through the Resend API and lists the DNS records to add.
6. `npx tsc --noEmit`, `npx eslint src`, `npx next build` pass. Migration applied and verified.
