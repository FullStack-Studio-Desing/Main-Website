-- A task the studio adds shows up on the client's project and on their iPhone.
-- Tasks created from a ticket (nested inside tickets_ensure_task) stay quiet:
-- the ticket itself is the thing the client already knows about.
-- Safe to run again.

create or replace function public.push_on_task_created()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if pg_trigger_depth() > 1 or new.status = 'done' or new.client_id is null then
    return new;
  end if;
  if exists (
    select 1 from public.profiles p
    where p.id = new.created_by and p.role = 'client'
  ) then
    return new;
  end if;

  perform public.notify_client_devices(
    new.client_id,
    'New task',
    btrim(new.title),
    '/portal/projects/' || new.project_id::text || '#tasks'
  );
  return new;
end;
$$;

drop trigger if exists project_tasks_push_created on public.project_tasks;
create trigger project_tasks_push_created
  after insert on public.project_tasks
  for each row execute function public.push_on_task_created();
