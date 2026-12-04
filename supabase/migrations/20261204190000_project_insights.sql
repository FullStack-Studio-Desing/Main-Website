-- Insights per project (a client can have several sites): where each project's numbers
-- come from, and the latest synced snapshot. Replaces client_integrations / client_insights,
-- whose rows are copied into each client's main project (active first, then oldest).
-- Service-role access only, like the client tables.

create table if not exists public.project_integrations (
  project_id uuid primary key references public.projects (id) on delete cascade,
  client_id uuid not null references public.clients (id) on delete cascade,
  ga4_property_id text check (ga4_property_id is null or ga4_property_id ~ '^[0-9]{4,20}$'),
  gsc_site_url text check (gsc_site_url is null or char_length(gsc_site_url) between 4 and 300),
  google_ads_customer_id text check (google_ads_customer_id is null or google_ads_customer_id ~ '^[0-9]{10}$'),
  meta_ad_account_id text check (meta_ad_account_id is null or meta_ad_account_id ~ '^[0-9]{5,25}$'),
  meta_access_token text check (meta_access_token is null or char_length(meta_access_token) between 20 and 2000),
  updated_at timestamptz not null default now()
);

create table if not exists public.project_insights (
  project_id uuid primary key references public.projects (id) on delete cascade,
  client_id uuid not null references public.clients (id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  errors jsonb not null default '{}'::jsonb,
  synced_at timestamptz not null default now()
);

create index if not exists project_integrations_client_idx on public.project_integrations (client_id);
create index if not exists project_insights_client_idx on public.project_insights (client_id);

drop trigger if exists project_integrations_set_updated_at on public.project_integrations;
create trigger project_integrations_set_updated_at
  before update on public.project_integrations
  for each row execute function public.set_updated_at();

alter table public.project_integrations enable row level security;
alter table public.project_insights enable row level security;
revoke all on table public.project_integrations from anon, authenticated;
revoke all on table public.project_insights from anon, authenticated;

-- Carry existing client-level setup over to each client's main project.
insert into public.project_integrations
  (project_id, client_id, ga4_property_id, gsc_site_url, google_ads_customer_id, meta_ad_account_id, meta_access_token)
select main.id, i.client_id, i.ga4_property_id, i.gsc_site_url, i.google_ads_customer_id, i.meta_ad_account_id, i.meta_access_token
from public.client_integrations i
cross join lateral (
  select p.id from public.projects p
  where p.client_id = i.client_id
  order by (p.status in ('active', 'planning')) desc, p.created_at
  limit 1
) main
on conflict (project_id) do nothing;

insert into public.project_insights (project_id, client_id, data, errors, synced_at)
select main.id, s.client_id, s.data, s.errors, s.synced_at
from public.client_insights s
cross join lateral (
  select p.id from public.projects p
  where p.client_id = s.client_id
  order by (p.status in ('active', 'planning')) desc, p.created_at
  limit 1
) main
on conflict (project_id) do nothing;
