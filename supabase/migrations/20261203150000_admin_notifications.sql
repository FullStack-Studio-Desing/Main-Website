-- Admin notification inbox: every client action writes one row per admin login.
-- Reuses public.notifications (client push inbox) with a read marker, a kind, and the client.
-- Safe to run again.

alter table public.notifications add column if not exists read_at timestamptz;
alter table public.notifications add column if not exists kind text;
alter table public.notifications
  add column if not exists client_id uuid references public.clients (id) on delete cascade;

create index if not exists notifications_user_unread_idx
  on public.notifications (user_id, created_at desc)
  where read_at is null;

-- Logins may mark their own rows read; nothing else is writable from the API.
grant update (read_at) on table public.notifications to authenticated;

drop policy if exists "mark own notifications read" on public.notifications;
create policy "mark own notifications read" on public.notifications
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- One inbox row per admin. Title reads "<what happened> · <company>".
create or replace function public.notify_admins(
  target_client uuid,
  note_kind text,
  note_action text,
  note_body text,
  note_path text
) returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  company text;
  note_title text;
  note_text text;
begin
  if note_action is null then
    return;
  end if;
  select company_name into company from public.clients where id = target_client;
  note_title := left(note_action || coalesce(' · ' || company, ''), 120);
  note_text := left(coalesce(nullif(btrim(regexp_replace(note_body, '\s+', ' ', 'g')), ''), note_action), 180);

  insert into public.notifications (user_id, title, body, path, kind, client_id)
  select p.id, note_title, note_text, note_path, note_kind, target_client
  from public.profiles p
  where p.role = 'admin';
end;
$$;

revoke all on function public.notify_admins(uuid, text, text, text, text) from public, anon, authenticated;

-- Tickets: the client's first message is the new ticket; later ones are replies.
create or replace function public.admin_note_on_client_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  t record;
  first_message boolean;
begin
  if new.author_role is distinct from 'client' or new.kind is distinct from 'reply' then
    return new;
  end if;
  select number, title into t from public.tickets where id = new.ticket_id;
  select not exists (
    select 1 from public.ticket_messages m
    where m.ticket_id = new.ticket_id
      and m.id <> new.id
      and m.author_role = 'client'
      and m.kind = 'reply'
  ) into first_message;

  perform public.notify_admins(
    new.client_id,
    case when first_message then 'ticket_opened' else 'ticket_reply' end,
    case when first_message then 'New ticket ' else 'Reply on ' end || coalesce(t.number, 'a ticket'),
    case
      when first_message then coalesce(t.title, '') || coalesce(': ' || nullif(btrim(new.body), ''), '')
      else coalesce(nullif(btrim(new.body), ''), 'Sent an attachment.')
    end,
    case when t.number is null then '/admin/tickets' else '/admin/tickets/' || t.number end
  );
  return new;
end;
$$;

drop trigger if exists ticket_messages_admin_note on public.ticket_messages;
create trigger ticket_messages_admin_note
  after insert on public.ticket_messages
  for each row execute function public.admin_note_on_client_message();

-- Meeting requests from the portal or app.
create or replace function public.admin_note_on_meeting_request()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.notify_admins(
    new.client_id,
    'meeting_request',
    'Meeting request',
    new.title || coalesce(' · from ' || nullif(btrim(new.requester_name), ''), ''),
    '/admin#meeting-requests'
  );
  return new;
end;
$$;

drop trigger if exists meeting_requests_admin_note on public.meeting_requests;
create trigger meeting_requests_admin_note
  after insert on public.meeting_requests
  for each row execute function public.admin_note_on_meeting_request();

-- Card payments (Mercado Pago) once they are paid. Manual entries by the studio are skipped.
create or replace function public.admin_note_on_payment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status is distinct from 'paid' or new.method is distinct from 'Mercado Pago' then
    return new;
  end if;
  if tg_op = 'UPDATE' and old.status = 'paid' then
    return new;
  end if;
  perform public.notify_admins(
    new.client_id,
    'payment',
    'Payment received',
    to_char(new.amount, 'FM999,999,990.00') || ' ' || new.currency
      || coalesce(' · ' || nullif(btrim(new.period_label), ''), ''),
    '/admin/clients/' || new.client_id::text || '#payments'
  );
  return new;
end;
$$;

drop trigger if exists payments_admin_note on public.payments;
create trigger payments_admin_note
  after insert or update of status on public.payments
  for each row execute function public.admin_note_on_payment();

-- Contracts accepted in the portal.
create or replace function public.admin_note_on_contract()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  c record;
begin
  select coalesce(nullif(btrim(label), ''), file_name) as title, project_id into c from public.project_contracts where id = new.contract_id;
  perform public.notify_admins(
    new.client_id,
    'contract',
    'Contract signed',
    coalesce(c.title, 'Contract') || ' · signed by ' || new.full_name,
    coalesce('/admin/projects/' || c.project_id::text, '/admin/clients/' || new.client_id::text)
  );
  return new;
end;
$$;

drop trigger if exists contract_acceptances_admin_note on public.contract_acceptances;
create trigger contract_acceptances_admin_note
  after insert on public.contract_acceptances
  for each row execute function public.admin_note_on_contract();

-- Client feedback on project updates (approved, changes requested, comment).
create or replace function public.admin_note_on_update_feedback()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.notify_admins(
    new.client_id,
    'feedback',
    case new.kind
      when 'approved' then 'Update approved'
      when 'changes_requested' then 'Changes requested'
      else 'New comment'
    end,
    coalesce(nullif(btrim(new.body), ''), 'On a project update')
      || coalesce(' · ' || nullif(btrim(new.author_name), ''), ''),
    '/admin/projects/' || new.project_id::text
  );
  return new;
end;
$$;

drop trigger if exists project_update_feedback_admin_note on public.project_update_feedback;
create trigger project_update_feedback_admin_note
  after insert on public.project_update_feedback
  for each row execute function public.admin_note_on_update_feedback();

-- Cards saved by a client login (cards the studio adds are skipped).
create or replace function public.admin_note_on_card()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'client') then
    return new;
  end if;
  perform public.notify_admins(
    new.client_id,
    'card',
    'Card saved',
    initcap(coalesce(new.brand, 'Card')) || ' ending ' || coalesce(new.last_four, '····'),
    '/admin/clients/' || new.client_id::text || '#billing'
  );
  return new;
end;
$$;

drop trigger if exists payment_methods_admin_note on public.payment_methods;
create trigger payment_methods_admin_note
  after insert on public.payment_methods
  for each row execute function public.admin_note_on_card();
