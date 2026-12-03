-- Push every admin notification to the studio's iPhones (the app's admin mode).
-- Same inbox rows as 20261203150000_admin_notifications.sql, plus the send-push call that
-- notify_client_devices already makes for clients. Safe to run again.

create or replace function public.notify_admins(
  target_client uuid,
  note_kind text,
  note_action text,
  note_body text,
  note_path text
) returns void
language plpgsql
security definer
set search_path = public, net, vault
as $$
declare
  company text;
  note_title text;
  note_text text;
  ids jsonb;
  secret text;
begin
  if note_action is null then
    return;
  end if;
  select company_name into company from public.clients where id = target_client;
  note_title := left(note_action || coalesce(' · ' || company, ''), 120);
  note_text := left(coalesce(nullif(btrim(regexp_replace(note_body, '\s+', ' ', 'g')), ''), note_action), 180);

  insert into public.notifications (user_id, title, body, path, kind, client_id)
  select p.id, note_title, note_text, note_path, note_kind, target_client
  from public.profiles p
  where p.role = 'admin';

  select coalesce(jsonb_agg(p.id), '[]'::jsonb)
    into ids
  from public.profiles p
  where p.role = 'admin'
    and exists (select 1 from public.push_devices d where d.user_id = p.id);

  if ids = '[]'::jsonb then
    return;
  end if;

  select decrypted_secret
    into secret
  from vault.decrypted_secrets
  where name = 'push_dispatch_secret'
  limit 1;

  if secret is null then
    return;
  end if;

  -- A failed push must never block the client action that triggered it.
  begin
    perform net.http_post(
      url := 'https://cegandwlslskyxkzxfwi.supabase.co/functions/v1/send-push',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'x-push-secret', secret
      ),
      body := jsonb_build_object(
        'user_ids', ids,
        'title', note_title,
        'body', note_text,
        'path', note_path
      ),
      timeout_milliseconds := 5000
    );
  exception when others then
    raise warning 'admin push failed: %', sqlerrm;
  end;
end;
$$;

revoke all on function public.notify_admins(uuid, text, text, text, text) from public, anon, authenticated;
