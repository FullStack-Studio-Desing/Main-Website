-- Temporary app passwords the studio set for client logins, kept (encrypted with
-- CREDENTIALS_KEY) so an admin can see or re-send them until the person chooses
-- their own password, which deletes the row. Service role only.

create table if not exists public.portal_temp_passwords (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  client_id uuid not null references public.clients (id) on delete cascade,
  email text not null,
  password_encrypted text not null,
  created_at timestamptz not null default now(),
  emailed_at timestamptz
);

create index if not exists portal_temp_passwords_client_idx on public.portal_temp_passwords (client_id);

alter table public.portal_temp_passwords enable row level security;
revoke all on table public.portal_temp_passwords from anon, authenticated;
