-- A tiny stand-in for a Supabase database, for testing supabase/giddit/*.sql on a throwaway local Postgres.
-- NEVER run this on a real database. It also adds pretend "DJ app" objects (same names GIDDIT used to use) so the
-- test can prove GIDDIT's SQL leaves them alone.
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin bypassrls; end if;
end $$;
create schema auth;
create table auth.users (
  id uuid primary key default gen_random_uuid(),
  email text,
  raw_user_meta_data jsonb not null default '{}',
  raw_app_meta_data jsonb not null default '{}',
  invited_at timestamptz,
  last_sign_in_at timestamptz
);
create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;
grant usage on schema auth to anon, authenticated, service_role;
grant execute on function auth.uid() to anon, authenticated, service_role;

-- The pretend DJ app.
create table public.profiles (id uuid primary key references auth.users (id) on delete cascade, dj_name text);
create function public.is_admin() returns boolean language sql as $$ select false $$;
create function public.handle_new_user() returns trigger language plpgsql as $$
begin insert into public.profiles (id, dj_name) values (new.id, 'dj') on conflict do nothing; return new; end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();
