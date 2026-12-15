-- Giddit learns from people like you (owner, Dec 15): "what he learns from others stays private to him but he can use
-- that info to help others… if they are similar in body weight or something." Safe to run twice. Neon Console →
-- SQL Editor → paste → Run.
--
-- Adds coarse groups to the anonymous patterns from 0002: h_band, w_band, a_band are height, weight and age BANDS
-- (1–5, 0 = not given; never the real numbers),
-- the goal, and which ready-made workout someone kept doing. Still no user id, email, name, exact date or free text.
-- Giddit only sees a combination once 5 or more people share it, and never who they were or how it was put together.

alter table public.gid_patterns add column if not exists h_band smallint not null default 0 check (h_band between 0 and 5);
alter table public.gid_patterns add column if not exists w_band smallint not null default 0 check (w_band between 0 and 5);
alter table public.gid_patterns add column if not exists a_band smallint not null default 0 check (a_band between 0 and 5);
alter table public.gid_patterns add column if not exists goal text not null default '' check (goal ~ '^[a-z ]{0,24}$');
alter table public.gid_patterns add column if not exists item text not null default '' check (item ~ '^[a-z0-9-]{0,48}$');

-- One more kind: a ready-made workout done 3 or more times ("kept").
alter table public.gid_patterns drop constraint if exists gid_patterns_kind_check;
alter table public.gid_patterns add constraint gid_patterns_kind_check check (kind in ('plan_kept', 'plan_dropped', 'level_up', 'workout_kept'));

-- What works for people like you: kept workouts by level and body bands, groups of 5 or more only.
create or replace view public.gid_similar as
  select level, h_band, w_band, item, count(*)::int as n
  from public.gid_patterns
  where kind = 'workout_kept' and item <> ''
    and created_month >= (date_trunc('month', now()) - interval '24 months')::date
  group by level, h_band, w_band, item
  having count(*) >= 5;
revoke all on public.gid_similar from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'authenticated') then execute 'revoke all on public.gid_similar from authenticated'; end if;
  if exists (select 1 from pg_roles where rolname = 'anonymous') then execute 'revoke all on public.gid_similar from anonymous'; end if;
  if exists (select 1 from pg_roles where rolname = 'anon') then execute 'revoke all on public.gid_similar from anon'; end if;
end $$;
