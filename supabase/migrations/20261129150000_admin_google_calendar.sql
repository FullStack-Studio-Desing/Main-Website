-- Per-admin Google Calendar OAuth tokens (service-role access only).

create table if not exists public.admin_google_calendar (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  google_email text not null check (char_length(btrim(google_email)) between 3 and 320),
  refresh_token text not null,
  access_token text,
  access_token_expires_at timestamptz,
  calendar_id text not null default 'primary' check (char_length(calendar_id) between 1 and 200),
  connected_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists admin_google_calendar_set_updated_at on public.admin_google_calendar;
create trigger admin_google_calendar_set_updated_at
  before update on public.admin_google_calendar
  for each row execute function public.set_updated_at();

alter table public.admin_google_calendar enable row level security;
revoke all on table public.admin_google_calendar from anon;
revoke all on table public.admin_google_calendar from authenticated;
-- No policies: browser clients never touch this table. Server uses the service role.
