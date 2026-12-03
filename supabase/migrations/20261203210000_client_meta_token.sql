-- Per-client Meta ads token (each client's own System User / app token).
-- Same table as the other client sources: service-role access only, never sent to browsers.

alter table public.client_integrations
  add column if not exists meta_access_token text
  check (meta_access_token is null or char_length(meta_access_token) between 20 and 2000);
