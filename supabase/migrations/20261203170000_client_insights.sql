-- Client insights: the studio's Google connection, per-client data sources, and the
-- nightly snapshot the client app reads. Service-role access only.

-- One studio-wide Google sign-in (read-only Analytics + Search Console + Ads).
create table if not exists public.admin_google_insights (
  id smallint primary key default 1 check (id = 1),
  google_email text not null check (char_length(btrim(google_email)) between 3 and 320),
  refresh_token text not null,
  access_token text,
  access_token_expires_at timestamptz,
  scopes text,
  connected_by uuid references public.profiles (id) on delete set null,
  connected_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Which property/site/account each client's numbers come from.
create table if not exists public.client_integrations (
  client_id uuid primary key references public.clients (id) on delete cascade,
  ga4_property_id text check (ga4_property_id is null or ga4_property_id ~ '^[0-9]{4,20}$'),
  gsc_site_url text check (gsc_site_url is null or char_length(gsc_site_url) between 4 and 300),
  google_ads_customer_id text check (google_ads_customer_id is null or google_ads_customer_id ~ '^[0-9]{10}$'),
  meta_ad_account_id text check (meta_ad_account_id is null or meta_ad_account_id ~ '^[0-9]{5,25}$'),
  updated_at timestamptz not null default now()
);

-- Latest synced numbers per client, shaped like the app's PortalInsights.
create table if not exists public.client_insights (
  client_id uuid primary key references public.clients (id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  errors jsonb not null default '{}'::jsonb,
  synced_at timestamptz not null default now()
);

drop trigger if exists admin_google_insights_set_updated_at on public.admin_google_insights;
create trigger admin_google_insights_set_updated_at
  before update on public.admin_google_insights
  for each row execute function public.set_updated_at();

drop trigger if exists client_integrations_set_updated_at on public.client_integrations;
create trigger client_integrations_set_updated_at
  before update on public.client_integrations
  for each row execute function public.set_updated_at();

alter table public.admin_google_insights enable row level security;
alter table public.client_integrations enable row level security;
alter table public.client_insights enable row level security;
revoke all on table public.admin_google_insights from anon, authenticated;
revoke all on table public.client_integrations from anon, authenticated;
revoke all on table public.client_insights from anon, authenticated;
-- No policies: browsers and the app never touch these tables. The server uses the
-- service role and scopes every read to the signed-in client's id.
