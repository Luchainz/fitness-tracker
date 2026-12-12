-- Gid learns from everyone, anonymously (owner, Dec 12). Safe to run twice. Neon Console → SQL Editor → paste → Run.
--
-- What is stored: coarse, anonymous patterns only, e.g. "a beginner kept a 3-day strength plan for 6 weeks" or
-- "someone moved from Beginner to Intermediate after 9 weeks". There is NO user id, email, name, date of birth,
-- weight or free text in this table, so a row can't be traced back to a person, and one person's details are never
-- shown to another. People can turn it off in Settings ("Help Gid learn"). Only the server writes and reads it (the
-- Data API roles get nothing), and Gid only sees totals of 5 or more.
create table if not exists public.gid_patterns (
  id bigserial primary key,
  kind text not null check (kind in ('plan_kept', 'plan_dropped', 'level_up')),
  level smallint not null check (level between 0 and 2),        -- Beginner / Intermediate / Advanced at the time
  plan_kind text not null default '' check (length(plan_kind) <= 24), -- e.g. 'strength', 'hiit', 'running', or ''
  weeks smallint not null default 0 check (weeks between 0 and 104),
  days_per_week smallint not null default 0 check (days_per_week between 0 and 7),
  created_month date not null default date_trunc('month', now())::date  -- month only, never the exact time
);
alter table public.gid_patterns enable row level security;
revoke all on public.gid_patterns from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'authenticated') then execute 'revoke all on public.gid_patterns from authenticated'; end if;
  if exists (select 1 from pg_roles where rolname = 'anonymous') then execute 'revoke all on public.gid_patterns from anonymous'; end if;
  if exists (select 1 from pg_roles where rolname = 'anon') then execute 'revoke all on public.gid_patterns from anon'; end if;
end $$;
revoke all on sequence public.gid_patterns_id_seq from public;

-- Totals Gid reads. Groups smaller than 5 are left out so no small group can point to one person.
create or replace view public.gid_insights as
  select kind, level, plan_kind, days_per_week, count(*)::int as n,
         round(avg(weeks)::numeric, 1) as avg_weeks
  from public.gid_patterns
  where created_month >= (date_trunc('month', now()) - interval '24 months')::date
  group by kind, level, plan_kind, days_per_week
  having count(*) >= 5;
revoke all on public.gid_insights from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'authenticated') then execute 'revoke all on public.gid_insights from authenticated'; end if;
  if exists (select 1 from pg_roles where rolname = 'anonymous') then execute 'revoke all on public.gid_insights from anonymous'; end if;
  if exists (select 1 from pg_roles where rolname = 'anon') then execute 'revoke all on public.gid_insights from anon'; end if;
end $$;
