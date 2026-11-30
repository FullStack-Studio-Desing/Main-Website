-- Client portal phase 2: client file uploads, contract acceptance, feedback on project updates.
-- Idempotent: safe to run again.

-- 1. Project files: who uploaded, and whether the studio needs the client to accept it.
alter table public.project_contracts
  add column if not exists uploaded_by_role text not null default 'admin';
alter table public.project_contracts
  add column if not exists requires_acceptance boolean not null default false;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'project_contracts_uploaded_by_role_check'
  ) then
    alter table public.project_contracts
      add constraint project_contracts_uploaded_by_role_check
      check (uploaded_by_role in ('admin', 'client'));
  end if;
end $$;

-- Client uploads are written by the server with the service role, so no client insert policy.

-- 2. Contract acceptances: one per login per file.
create table if not exists public.contract_acceptances (
  id uuid primary key default extensions.gen_random_uuid(),
  contract_id uuid not null references public.project_contracts (id) on delete cascade,
  client_id uuid not null references public.clients (id) on delete cascade,
  accepted_by uuid references public.profiles (id) on delete set null,
  full_name text not null check (char_length(btrim(full_name)) between 2 and 120),
  ip text check (ip is null or char_length(ip) <= 64),
  user_agent text check (user_agent is null or char_length(user_agent) <= 400),
  accepted_at timestamptz not null default now(),
  unique (contract_id, accepted_by)
);

create index if not exists contract_acceptances_client_idx
  on public.contract_acceptances (client_id, accepted_at desc);

alter table public.contract_acceptances enable row level security;
revoke all on table public.contract_acceptances from anon;
grant select, insert, delete on table public.contract_acceptances to authenticated;

drop policy if exists "admins read contract acceptances" on public.contract_acceptances;
drop policy if exists "admins delete contract acceptances" on public.contract_acceptances;
drop policy if exists "clients read own contract acceptances" on public.contract_acceptances;
drop policy if exists "clients accept own contracts" on public.contract_acceptances;

create policy "admins read contract acceptances" on public.contract_acceptances
  for select to authenticated using (public.is_admin());
create policy "admins delete contract acceptances" on public.contract_acceptances
  for delete to authenticated using (public.is_admin());
create policy "clients read own contract acceptances" on public.contract_acceptances
  for select to authenticated using (client_id = public.current_client_id());
create policy "clients accept own contracts" on public.contract_acceptances
  for insert to authenticated
  with check (
    client_id = public.current_client_id()
    and accepted_by = auth.uid()
    and exists (
      select 1 from public.project_contracts c
      where c.id = contract_acceptances.contract_id
        and c.client_id = public.current_client_id()
        and c.visible_to_client
        and c.status = 'ready'
        and c.requires_acceptance
    )
  );

-- 3. Client feedback on project updates (approve a delivery, request changes, comment).
create table if not exists public.project_update_feedback (
  id uuid primary key default extensions.gen_random_uuid(),
  update_id uuid not null references public.project_updates (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  client_id uuid not null references public.clients (id) on delete cascade,
  author_id uuid references public.profiles (id) on delete set null,
  author_name text,
  kind text not null check (kind in ('approved', 'changes_requested', 'comment')),
  body text check (body is null or char_length(body) <= 4000),
  created_at timestamptz not null default now()
);

create index if not exists project_update_feedback_update_idx
  on public.project_update_feedback (update_id, created_at);
create index if not exists project_update_feedback_project_idx
  on public.project_update_feedback (project_id, created_at desc);

alter table public.project_update_feedback enable row level security;
revoke all on table public.project_update_feedback from anon;
grant select, insert, delete on table public.project_update_feedback to authenticated;

drop policy if exists "admins read update feedback" on public.project_update_feedback;
drop policy if exists "admins delete update feedback" on public.project_update_feedback;
drop policy if exists "clients read own update feedback" on public.project_update_feedback;
drop policy if exists "clients add own update feedback" on public.project_update_feedback;

create policy "admins read update feedback" on public.project_update_feedback
  for select to authenticated using (public.is_admin());
create policy "admins delete update feedback" on public.project_update_feedback
  for delete to authenticated using (public.is_admin());
create policy "clients read own update feedback" on public.project_update_feedback
  for select to authenticated using (client_id = public.current_client_id());
create policy "clients add own update feedback" on public.project_update_feedback
  for insert to authenticated
  with check (
    client_id = public.current_client_id()
    and author_id = auth.uid()
    and exists (
      select 1 from public.project_updates u
      where u.id = project_update_feedback.update_id
        and u.project_id = project_update_feedback.project_id
        and u.client_id = public.current_client_id()
        and u.visible_to_client
    )
  );
