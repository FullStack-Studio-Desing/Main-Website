-- Recurring invoices: a schedule that creates a new invoice every week or month.
-- The daily cron (/api/cron/recurring-invoices) issues every active schedule whose
-- next_run_on has arrived, then moves next_run_on to the following occurrence.

create table if not exists public.recurring_invoices (
  id uuid primary key default extensions.gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  project_id uuid references public.projects (id) on delete set null,
  payment_method_id uuid references public.payment_methods (id) on delete set null,
  title text not null check (char_length(btrim(title)) between 1 and 140),
  description text check (description is null or char_length(description) <= 4000),
  amount numeric(12, 2) not null check (amount > 0),
  currency text not null default 'USD' check (char_length(currency) = 3),
  frequency text not null check (frequency in ('weekly', 'monthly')),
  -- Monthly: 1-31; months without that day use their last day.
  day_of_month smallint check (day_of_month between 1 and 31),
  -- Weekly: 0 = Sunday … 6 = Saturday.
  day_of_week smallint check (day_of_week between 0 and 6),
  -- Each invoice is due this many days after it goes out.
  due_days smallint not null default 0 check (due_days between 0 and 90),
  charge_card boolean not null default false,
  send_email boolean not null default true,
  active boolean not null default true,
  next_run_on date not null,
  last_run_on date,
  last_invoice_id uuid references public.invoices (id) on delete set null,
  last_error text check (last_error is null or char_length(last_error) <= 500),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    (frequency = 'monthly' and day_of_month is not null)
    or (frequency = 'weekly' and day_of_week is not null)
  )
);

create index if not exists recurring_invoices_client_idx on public.recurring_invoices (client_id);
create index if not exists recurring_invoices_due_idx on public.recurring_invoices (next_run_on) where active;

drop trigger if exists recurring_invoices_set_updated_at on public.recurring_invoices;
create trigger recurring_invoices_set_updated_at
  before update on public.recurring_invoices
  for each row execute function public.set_updated_at();

alter table public.recurring_invoices enable row level security;
revoke all on table public.recurring_invoices from anon;
grant select, insert, update, delete on table public.recurring_invoices to authenticated;

drop policy if exists "admins manage recurring invoices" on public.recurring_invoices;
create policy "admins manage recurring invoices" on public.recurring_invoices
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Which schedule created an invoice.
alter table public.invoices
  add column if not exists recurring_id uuid references public.recurring_invoices (id) on delete set null;
create index if not exists invoices_recurring_idx on public.invoices (recurring_id);
