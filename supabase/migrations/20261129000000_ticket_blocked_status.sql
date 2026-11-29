-- Add blocked to ticket pipeline statuses (Not started → Working → Blocked → Resolved).

alter table public.tickets
  drop constraint if exists tickets_status_check;

alter table public.tickets
  add constraint tickets_status_check
  check (status in (
    'open',
    'awaiting_studio',
    'awaiting_client',
    'in_progress',
    'blocked',
    'resolved',
    'closed'
  ));
