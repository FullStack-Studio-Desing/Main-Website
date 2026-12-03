-- The studio's Meta (Facebook/Instagram) ads token, pasted in Admin → Config.
-- Service-role access only; the admin UI never reads the token back.

create table if not exists public.admin_meta_insights (
  id smallint primary key default 1 check (id = 1),
  access_token text not null check (char_length(access_token) between 20 and 2000),
  account_name text,
  set_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now()
);

drop trigger if exists admin_meta_insights_set_updated_at on public.admin_meta_insights;
create trigger admin_meta_insights_set_updated_at
  before update on public.admin_meta_insights
  for each row execute function public.set_updated_at();

alter table public.admin_meta_insights enable row level security;
revoke all on table public.admin_meta_insights from anon, authenticated;
