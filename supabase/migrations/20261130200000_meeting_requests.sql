-- Client meeting requests: the client proposes time slots, the studio approves one
-- (creating a Google Meet invite) or declines. Idempotent: safe to run again.

create table if not exists public.meeting_requests (
  id uuid primary key default extensions.gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  requested_by uuid references public.profiles (id) on delete set null,
  requester_name text,
  requester_email text not null check (char_length(requester_email) between 3 and 320),
  title text not null check (char_length(btrim(title)) between 3 and 140),
  description text check (description is null or char_length(description) <= 4000),
  duration_minutes integer not null default 30 check (duration_minutes in (15, 30, 45, 60, 90)),
  -- [{ "start": ISO timestamp }], 1–5 proposed start times.
  slots jsonb not null check (jsonb_typeof(slots) = 'array' and jsonb_array_length(slots) between 1 and 5),
  time_zone text check (time_zone is null or char_length(time_zone) <= 64),
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'declined', 'cancelled')),
  approved_start timestamptz,
  decided_by uuid references public.profiles (id) on delete set null,
  decided_at timestamptz,
  decline_reason text check (decline_reason is null or char_length(decline_reason) <= 1000),
  google_event_id text,
  meet_link text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists meeting_requests_client_idx
  on public.meeting_requests (client_id, created_at desc);
create index if not exists meeting_requests_pending_idx
  on public.meeting_requests (created_at)
  where status = 'pending';

drop trigger if exists meeting_requests_set_updated_at on public.meeting_requests;
create trigger meeting_requests_set_updated_at
  before update on public.meeting_requests
  for each row execute function public.set_updated_at();

alter table public.meeting_requests enable row level security;
revoke all on table public.meeting_requests from anon;
grant select, insert, update, delete on table public.meeting_requests to authenticated;

drop policy if exists "admins manage meeting requests" on public.meeting_requests;
drop policy if exists "clients read own meeting requests" on public.meeting_requests;
drop policy if exists "clients create own meeting requests" on public.meeting_requests;
drop policy if exists "clients cancel own pending meeting requests" on public.meeting_requests;

create policy "admins manage meeting requests" on public.meeting_requests
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "clients read own meeting requests" on public.meeting_requests
  for select to authenticated using (client_id = public.current_client_id());
create policy "clients create own meeting requests" on public.meeting_requests
  for insert to authenticated
  with check (
    client_id = public.current_client_id()
    and requested_by = auth.uid()
    and status = 'pending'
    and approved_start is null
    and decided_by is null
    and google_event_id is null
  );
-- Clients may only withdraw a request that is still pending.
create policy "clients cancel own pending meeting requests" on public.meeting_requests
  for update to authenticated
  using (client_id = public.current_client_id() and status = 'pending')
  with check (client_id = public.current_client_id() and status = 'cancelled');
