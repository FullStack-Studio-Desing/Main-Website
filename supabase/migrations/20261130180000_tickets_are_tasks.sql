-- Client tickets on a project are project tasks.
-- * A ticket with a project gets a linked task (task_id) on insert, or when a project is set later.
-- * Status stays in sync both ways, so the task board and the ticket pipeline never disagree,
--   and every client ticket counts toward project progress.
-- Idempotent: safe to run again.

-- Ticket status → task status.
create or replace function public.ticket_status_to_task(status text)
returns text
language sql
immutable
as $$
  select case status
    when 'open' then 'todo'
    when 'awaiting_studio' then 'todo'
    when 'in_progress' then 'in_progress'
    when 'awaiting_client' then 'in_progress'
    when 'blocked' then 'blocked'
    when 'resolved' then 'done'
    when 'closed' then 'done'
    else 'todo'
  end
$$;

-- Task status → ticket status.
create or replace function public.task_status_to_ticket(status text)
returns text
language sql
immutable
as $$
  select case status
    when 'todo' then 'open'
    when 'in_progress' then 'in_progress'
    when 'blocked' then 'blocked'
    when 'done' then 'resolved'
    else 'open'
  end
$$;

-- Create the linked task when a ticket gets a project.
create or replace function public.tickets_ensure_task()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  new_task_id uuid;
begin
  if new.project_id is null or new.task_id is not null then
    return new;
  end if;
  -- Runs as definer: only ever create tasks on the ticket's own client's project.
  if not exists (
    select 1 from public.projects p where p.id = new.project_id and p.client_id = new.client_id
  ) then
    return new;
  end if;

  insert into public.project_tasks (project_id, client_id, title, details, status, priority, created_by, completed_at)
  values (
    new.project_id,
    new.client_id,
    left(new.title, 200),
    left(new.description || E'\n\nFrom ticket ' || new.number || '.', 4000),
    public.ticket_status_to_task(new.status),
    new.priority,
    new.created_by,
    case when public.ticket_status_to_task(new.status) = 'done' then now() else null end
  )
  returning id into new_task_id;

  new.task_id := new_task_id;
  return new;
end;
$$;

drop trigger if exists tickets_ensure_task on public.tickets;
create trigger tickets_ensure_task
  before insert or update of project_id on public.tickets
  for each row execute function public.tickets_ensure_task();

-- Ticket status changed → move the task. Skips nested calls from the task-side sync.
create or replace function public.tickets_sync_task_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target text;
begin
  if pg_trigger_depth() > 1 or new.task_id is null then
    return new;
  end if;
  target := public.ticket_status_to_task(new.status);
  update public.project_tasks
     set status = target,
         completed_at = case when target = 'done' then coalesce(completed_at, now()) else null end
   where id = new.task_id
     and status <> target;
  return new;
end;
$$;

drop trigger if exists tickets_sync_task_status on public.tickets;
create trigger tickets_sync_task_status
  after update of status on public.tickets
  for each row
  when (old.status is distinct from new.status)
  execute function public.tickets_sync_task_status();

-- Task status changed → move the ticket, unless the ticket's status already maps to it
-- (e.g. awaiting_client and in_progress both mean the task is in progress).
create or replace function public.project_tasks_sync_ticket_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target text;
begin
  if pg_trigger_depth() > 1 then
    return new;
  end if;
  target := public.task_status_to_ticket(new.status);
  update public.tickets
     set status = target,
         resolved_at = case when target = 'resolved' then coalesce(resolved_at, now()) else null end,
         closed_at = case when target = 'resolved' then closed_at else null end
   where task_id = new.id
     and public.ticket_status_to_task(status) <> new.status;
  return new;
end;
$$;

drop trigger if exists project_tasks_sync_ticket_status on public.project_tasks;
create trigger project_tasks_sync_ticket_status
  after update of status on public.project_tasks
  for each row
  when (old.status is distinct from new.status)
  execute function public.project_tasks_sync_ticket_status();

-- Backfill: give existing project tickets their task (fires tickets_ensure_task).
update public.tickets
   set project_id = project_id
 where project_id is not null
   and task_id is null;
