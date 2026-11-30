# Client Portal ↔ Admin Connection Plan

**Date:** 2026-11-30 · **Owner:** Diego · **Scope:** client portal only (`/portal`). The admin side is not changed.

## 1. What the admin can do today

| Area | Admin capabilities |
|---|---|
| Dashboard | Stats (clients, collected, outstanding, projects, tickets), Google Calendar (week/month/list, create Meet, RSVP, edit), recent payments, open tickets, unpaid invoices, projects due soon |
| Clients | Create/edit company, plan, tax ID, contacts, people; tabs: overview, projects, invoices, payments, cards, reports, support, **portal access (logins)** |
| Projects | Task board (status/priority/due), updates (note/milestone/blocker/delivery, client visibility), contracts (R2 upload, visibility, labels), billing panel |
| Support | Pipeline board, assign, priority, category, status, internal notes, attachments, time tracking, **create task from ticket**, bulk update |
| Invoices / Payments | Create, send, charge saved card, void, mark paid, pay links, refunds, MXN FX |
| Reports | Draft and publish monthly reports |
| Config | Google Calendar connection |

## 2. What the client portal has today

Overview (stats, oldest unpaid invoice, project progress, latest updates), Projects (read-only tasks, updates, contracts, billing), Support (create, reply, resolve, attachments), Invoices (view and pay), Payments, Payment methods (save cards), Reports, Company (read-only).

## 3. Gap matrix: admin feature → client counterpart

| Admin feature | Client today | Gap | Phase |
|---|---|---|---|
| Dashboard inbox / due lists | Stats only | **Action center** ("needs your attention") + **unified activity feed** | 1 |
| Google Calendar + Meet creation | Nothing | **Meetings page**: upcoming and past meetings with the studio, join links, plus a "Book a call" button | 1 |
| Contracts per project + published reports | Scattered | **Documents hub** listing every shared contract, report, and invoice in one place | 1 |
| Ticket ↔ project link | Project "Support" tab says "coming soon" | Project tab lists that project's tickets; **new ticket is prefilled** with the project | 1 |
| Create task from ticket | Not visible | Ticket shows **"Tracked as task: … (status)"**; the task list shows the ticket it came from | 1 |
| Invoices | Pay only | **"Ask about this invoice"** opens a billing ticket prefilled with the invoice | 1 |
| Contacts / people editing | Read-only + "open a ticket" | **Self-service contacts and people** editing | 1 |
| Portal access (logins) | Nothing | **Team list** of who has portal access (read-only) | 1 |
| Project updates (delivery/milestone) | Read-only | Client **acknowledge / approve deliveries** and comment (new table `project_update_feedback`) | 2 |
| Contracts | Download | **Accept/sign acknowledgement** with timestamp and IP (new table `contract_acceptances`) | 2 |
| Billing details / plan | Read-only | **Change request** flow for billing email, tax ID, and plan upgrade (creates a typed ticket) | 2 |
| Client uploads | Ticket attachments only | **Project file drop** for briefs and assets (reuse R2 contract pipeline, `uploaded_by` = client) | 2 |
| Portal access | Admin only | **Invite teammates** (admin approval, Supabase invite) | 3 |
| Ticket time tracking | Hidden | Optional **hours used this month** per plan (opt-in flag per client) | 3 |
| Notifications | Email only | **In-portal notification bell** + email preferences | 3 |

## 4. Phase 1: build now (no schema changes)

1. **Overview action center + activity feed** (`src/lib/portal/portal-activity.ts`)
   - Attention: overdue or unpaid invoices, tickets awaiting the client, blocked tasks, contracts and reports shared in the last 14 days, upcoming meeting in the next 48 hours.
   - Feed: project updates, invoices issued, payments, studio ticket replies, reports published, contracts shared. Newest first, 12 items.
2. **Meetings** (`/portal/meetings`, `src/server/google/client-meetings.ts`)
   - Reads every connected admin calendar with the service role and keeps only events where an attendee email matches the client's email, contacts, people, or portal logins. Private and cancelled events are dropped.
   - Shows title, time, Meet/conference link, and attendee names; the "Book a call" button opens the studio scheduling page.
3. **Documents** (`/portal/documents`): contracts across every project (through the existing `/api/projects/contracts/[id]` gate), published reports, and invoices.
4. **Project ↔ Support**: the project Support tab lists that project's tickets; `/portal/tickets/new?project=<id>&category=<c>&title=<t>` prefills the form.
5. **Ticket ↔ Task**: the client ticket view shows the linked task and its status; the client task list links back to the source ticket.
6. **Invoice → billing ticket**: an "Ask about this invoice" button on the invoice detail page.
7. **Company self-service**: edit contacts and people through a client-scoped server action (`company-actions.ts`), plus a read-only Team (portal logins) card. Plan, tax ID, and billing email stay studio-controlled.

### Security notes
- Every client action derives `client_id` from the session, never from form input.
- Contacts and people writes use the service-role client, filtered by the session's `client_id`. RLS for clients stays read-only.
- The meeting filter is strict: an event shows only if a known client email is on the invite.

## 5. Phase 2 (built 2026-11-30)

Migration: `supabase/migrations/20261130120000_client_portal_phase2.sql`. Run it once in the Supabase SQL editor. Until then the portal hides these features and everything else keeps working.

- **Client file sharing**: the project Documents tab takes uploads (R2, same pipeline as contracts, `uploaded_by_role = 'client'`). The studio gets an email; admin sees a "From client" badge.
- **Contract acceptance**: admin marks a file "Ask client to accept". The client types a full name and confirms; name, time, IP, and browser are stored in `contract_acceptances`. Shows in the action center, on the Documents hub, and as "Accepted by …" in admin.
- **Update feedback**: on delivery and milestone updates the client can Approve or Request changes, and comment on any update. Stored in `project_update_feedback`, shown under each update in the admin feed, emailed to the studio.

## 6. Phase 3 (planned, not built)

```sql
-- Phase 2
create table project_update_feedback (id uuid pk, update_id uuid fk, client_id uuid fk, author_id uuid, kind text check (kind in ('ack','approve','changes_requested','comment')), body text, created_at timestamptz);
create table contract_acceptances (id uuid pk, contract_id uuid fk, client_id uuid fk, accepted_by uuid, full_name text, ip inet, user_agent text, accepted_at timestamptz);
-- Phase 3
create table portal_invitations (...); create table portal_notifications (...);
```
