-- Project logins: website + username + password the studio keeps for a client project.
-- Passwords and notes are encrypted by the app (AES-256-GCM, CREDENTIALS_KEY) before they
-- reach this table. No RLS policies: only the server (service role) reads or writes it.

create table if not exists public.project_credentials (
  id uuid primary key default extensions.gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  client_id uuid not null references public.clients (id) on delete cascade,
  label text not null check (char_length(btrim(label)) between 1 and 120),
  url text check (url is null or char_length(url) <= 500),
  username text check (username is null or char_length(username) <= 200),
  password_encrypted text,
  notes_encrypted text,
  created_by uuid references public.profiles (id) on delete set null,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists project_credentials_project_idx on public.project_credentials (project_id, label);

drop trigger if exists project_credentials_set_updated_at on public.project_credentials;
create trigger project_credentials_set_updated_at
  before update on public.project_credentials
  for each row execute function public.set_updated_at();

alter table public.project_credentials enable row level security;
revoke all on table public.project_credentials from anon, authenticated;
