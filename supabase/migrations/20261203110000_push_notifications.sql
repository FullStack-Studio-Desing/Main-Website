-- Client push devices and the notification rows that fan out to them.
-- Studio replies, sent invoices, and decided meetings notify every client login on that company.

create extension if not exists pg_net;

create table if not exists public.push_devices (
  token text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  platform text not null default 'ios' check (platform = 'ios'),
  environment text not null default 'sandbox' check (environment in ('sandbox', 'production')),
  updated_at timestamptz not null default now()
);

create index if not exists push_devices_user_idx on public.push_devices (user_id);

create table if not exists public.notifications (
  id uuid primary key default extensions.gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  body text not null check (char_length(body) between 1 and 180),
  path text check (path is null or char_length(path) <= 200),
  created_at timestamptz not null default now()
);

create index if not exists notifications_user_created_idx
  on public.notifications (user_id, created_at desc);

drop trigger if exists push_devices_set_updated_at on public.push_devices;
create trigger push_devices_set_updated_at
  before update on public.push_devices
  for each row execute function public.set_updated_at();

alter table public.push_devices enable row level security;
alter table public.notifications enable row level security;

revoke all on table public.push_devices from anon, authenticated;
revoke all on table public.notifications from anon, authenticated;
grant select, insert, update, delete on table public.push_devices to authenticated;
grant select on table public.notifications to authenticated;

drop policy if exists "own push devices" on public.push_devices;
create policy "own push devices" on public.push_devices
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "read own notifications" on public.notifications;
create policy "read own notifications" on public.notifications
  for select to authenticated
  using (user_id = auth.uid());

-- Writes one inbox row per client login, then asks the send-push edge function to deliver.
create or replace function public.notify_client_devices(
  target_client uuid,
  push_title text,
  push_body text,
  push_path text
) returns void
language plpgsql
security definer
set search_path = public, net, vault
as $$
declare
  ids jsonb;
  secret text;
begin
  if target_client is null or push_title is null or push_body is null then
    return;
  end if;

  insert into public.notifications (user_id, title, body, path)
  select p.id, left(push_title, 120), left(push_body, 180), push_path
  from public.profiles p
  where p.client_id = target_client
    and p.role = 'client';

  select coalesce(jsonb_agg(p.id), '[]'::jsonb)
    into ids
  from public.profiles p
  where p.client_id = target_client
    and p.role = 'client';

  if ids = '[]'::jsonb then
    return;
  end if;

  select decrypted_secret
    into secret
  from vault.decrypted_secrets
  where name = 'push_dispatch_secret'
  limit 1;

  if secret is null then
    return;
  end if;

  perform net.http_post(
    url := 'https://cegandwlslskyxkzxfwi.supabase.co/functions/v1/send-push',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-push-secret', secret
    ),
    body := jsonb_build_object(
      'user_ids', ids,
      'title', left(push_title, 120),
      'body', left(push_body, 180),
      'path', push_path
    ),
    timeout_milliseconds := 5000
  );
end;
$$;

revoke all on function public.notify_client_devices(uuid, text, text, text) from public, anon, authenticated;

create or replace function public.push_on_studio_reply()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  ticket_number text;
begin
  if new.author_role is distinct from 'admin' or new.kind is distinct from 'reply' then
    return new;
  end if;
  if new.body is null or char_length(btrim(new.body)) = 0 then
    return new;
  end if;
  select number into ticket_number from public.tickets where id = new.ticket_id;
  perform public.notify_client_devices(
    new.client_id,
    'New reply on ' || coalesce(ticket_number, 'your ticket'),
    btrim(new.body),
    case when ticket_number is null then '/portal/tickets' else '/portal/tickets/' || ticket_number end
  );
  return new;
end;
$$;

drop trigger if exists ticket_messages_push_studio_reply on public.ticket_messages;
create trigger ticket_messages_push_studio_reply
  after insert on public.ticket_messages
  for each row execute function public.push_on_studio_reply();

create or replace function public.push_on_invoice_sent()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status is distinct from 'sent' then
    return new;
  end if;
  if tg_op = 'UPDATE' and old.status = 'sent' then
    return new;
  end if;
  perform public.notify_client_devices(
    new.client_id,
    'Invoice ' || new.number,
    new.title || ' is ready to pay.',
    '/portal/invoices/' || new.id::text
  );
  return new;
end;
$$;

drop trigger if exists invoices_push_sent on public.invoices;
create trigger invoices_push_sent
  after insert or update of status on public.invoices
  for each row execute function public.push_on_invoice_sent();

create or replace function public.push_on_meeting_decision()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op <> 'UPDATE' or old.status = new.status then
    return new;
  end if;
  if new.status = 'approved' then
    perform public.notify_client_devices(
      new.client_id,
      'Meeting confirmed',
      new.title,
      '/portal/meetings'
    );
  elsif new.status = 'declined' then
    perform public.notify_client_devices(
      new.client_id,
      'Meeting request declined',
      coalesce(nullif(btrim(new.decline_reason), ''), new.title),
      '/portal/meetings'
    );
  end if;
  return new;
end;
$$;

drop trigger if exists meeting_requests_push_decision on public.meeting_requests;
create trigger meeting_requests_push_decision
  after update of status on public.meeting_requests
  for each row execute function public.push_on_meeting_decision();
