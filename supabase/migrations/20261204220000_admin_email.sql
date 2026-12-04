-- Admin Email: threads and messages sent from tech@ / sales@ / info@ through Resend, and replies
-- received on reply.fullstackstudiodesign.com (Resend inbound webhook). Service role only.

create table if not exists public.email_settings (
  id smallint primary key default 1 check (id = 1),
  reply_domain text not null default 'reply.fullstackstudiodesign.com',
  resend_domain_id text,
  webhook_id text,
  webhook_secret text,
  updated_at timestamptz not null default now()
);

create table if not exists public.email_threads (
  id uuid primary key default extensions.gen_random_uuid(),
  mailbox text not null check (mailbox in ('tech', 'sales', 'info')),
  subject text not null,
  participants text[] not null default '{}',
  client_id uuid references public.clients (id) on delete set null,
  last_message_at timestamptz not null default now(),
  last_direction text check (last_direction in ('in', 'out')),
  snippet text,
  unread_count integer not null default 0,
  archived_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists email_threads_list_idx on public.email_threads (archived_at, last_message_at desc);
create index if not exists email_threads_client_idx on public.email_threads (client_id);

create table if not exists public.email_messages (
  id uuid primary key default extensions.gen_random_uuid(),
  thread_id uuid not null references public.email_threads (id) on delete cascade,
  direction text not null check (direction in ('in', 'out')),
  mailbox text,
  from_address text not null,
  from_name text,
  to_addresses text[] not null default '{}',
  cc_addresses text[] not null default '{}',
  subject text not null,
  html text,
  text text,
  style text check (style is null or style in ('plain', 'branded')),
  resend_id text unique,
  message_id text,
  in_reply_to text,
  status text not null,
  attachments jsonb not null default '[]'::jsonb,
  sent_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists email_messages_thread_idx on public.email_messages (thread_id, created_at);
create index if not exists email_messages_message_id_idx on public.email_messages (message_id);

drop trigger if exists email_settings_set_updated_at on public.email_settings;
create trigger email_settings_set_updated_at
  before update on public.email_settings
  for each row execute function public.set_updated_at();

alter table public.email_settings enable row level security;
alter table public.email_threads enable row level security;
alter table public.email_messages enable row level security;
revoke all on table public.email_settings from anon, authenticated;
revoke all on table public.email_threads from anon, authenticated;
revoke all on table public.email_messages from anon, authenticated;
