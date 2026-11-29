-- Project contracts (PDF-first files stored in private R2).

create table if not exists public.project_contracts (
  id uuid primary key default extensions.gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  client_id uuid not null references public.clients (id) on delete cascade,
  uploaded_by uuid references public.profiles (id) on delete set null,
  r2_key text not null unique,
  file_name text not null check (char_length(file_name) between 1 and 200),
  content_type text not null default 'application/pdf',
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 26214400),
  label text check (label is null or char_length(label) <= 140),
  visible_to_client boolean not null default true,
  status text not null default 'pending' check (status in ('pending', 'ready', 'rejected')),
  created_at timestamptz not null default now()
);

create index if not exists project_contracts_project_idx
  on public.project_contracts (project_id, created_at desc);

create index if not exists project_contracts_client_visible_idx
  on public.project_contracts (client_id, created_at desc)
  where visible_to_client and status = 'ready';

alter table public.project_contracts enable row level security;
revoke all on table public.project_contracts from anon;
grant select, insert, update, delete on table public.project_contracts to authenticated;

drop policy if exists "admins read project contracts" on public.project_contracts;
drop policy if exists "admins insert project contracts" on public.project_contracts;
drop policy if exists "admins update project contracts" on public.project_contracts;
drop policy if exists "admins delete project contracts" on public.project_contracts;
drop policy if exists "clients read own project contracts" on public.project_contracts;

create policy "admins read project contracts" on public.project_contracts
  for select to authenticated using (public.is_admin());
create policy "admins insert project contracts" on public.project_contracts
  for insert to authenticated with check (public.is_admin());
create policy "admins update project contracts" on public.project_contracts
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admins delete project contracts" on public.project_contracts
  for delete to authenticated using (public.is_admin());
create policy "clients read own project contracts" on public.project_contracts
  for select to authenticated
  using (
    client_id = public.current_client_id()
    and visible_to_client
    and status = 'ready'
  );
