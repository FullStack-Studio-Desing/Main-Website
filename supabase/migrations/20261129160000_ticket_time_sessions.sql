-- Timed work sessions on support tickets (admin-only).

create table if not exists public.ticket_time_sessions (
  id uuid primary key default extensions.gen_random_uuid(),
  ticket_id uuid not null references public.tickets (id) on delete cascade,
  client_id uuid not null references public.clients (id) on delete cascade,
  user_id uuid references public.profiles (id) on delete set null,
  started_at timestamptz not null default now(),
  stopped_at timestamptz,
  note text check (note is null or char_length(btrim(note)) <= 500),
  created_at timestamptz not null default now(),
  check (stopped_at is null or stopped_at >= started_at)
);

-- One running timer per admin at a time.
create unique index if not exists ticket_time_sessions_one_open_per_user
  on public.ticket_time_sessions (user_id)
  where stopped_at is null and user_id is not null;

create index if not exists ticket_time_sessions_ticket_idx
  on public.ticket_time_sessions (ticket_id, started_at desc);

alter table public.ticket_time_sessions enable row level security;
revoke all on table public.ticket_time_sessions from anon;
grant select, insert, update, delete on table public.ticket_time_sessions to authenticated;

drop policy if exists "admins read ticket time sessions" on public.ticket_time_sessions;
drop policy if exists "admins insert ticket time sessions" on public.ticket_time_sessions;
drop policy if exists "admins update ticket time sessions" on public.ticket_time_sessions;
drop policy if exists "admins delete ticket time sessions" on public.ticket_time_sessions;

create policy "admins read ticket time sessions" on public.ticket_time_sessions
  for select to authenticated using (public.is_admin());
create policy "admins insert ticket time sessions" on public.ticket_time_sessions
  for insert to authenticated with check (public.is_admin());
create policy "admins update ticket time sessions" on public.ticket_time_sessions
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admins delete ticket time sessions" on public.ticket_time_sessions
  for delete to authenticated using (public.is_admin());
