-- Allow multiple client portal logins per company.
drop index if exists public.profiles_one_login_per_client;
