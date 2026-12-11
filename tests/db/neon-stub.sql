-- A tiny stand-in for a Neon project with Neon Auth and the Data API turned on, for testing db/*.sql on a throwaway
-- local Postgres. NEVER run this on a real database.
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'anonymous') then create role anonymous nologin; end if;
end $$;

-- What Neon's Data API provides: auth.user_id() = the request JWT's `sub` (text), or null.
create schema auth;
create function auth.user_id() returns text language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')
$$;
grant usage on schema auth to authenticated, anonymous;
grant execute on function auth.user_id() to authenticated, anonymous;

-- What Neon Auth (Managed Better Auth) keeps: logins and how they sign in.
create schema neon_auth;
create table neon_auth."user" (
  id uuid primary key default gen_random_uuid(),
  name text not null default '',
  email text not null,
  "emailVerified" boolean not null default false,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now()
);
create table neon_auth.account (
  id uuid primary key default gen_random_uuid(),
  "userId" uuid not null references neon_auth."user" (id) on delete cascade,
  "accountId" text not null default '',
  "providerId" text not null,
  "createdAt" timestamptz not null default now()
);

-- Neon's Data API setup grants the authenticated role everything in public by default; GIDDIT's file must undo that.
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
