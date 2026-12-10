-- Friends see what you plan today (owner, Dec 10): allow activity rows of kind 'plan'.
-- Run once in the Supabase SQL Editor. Safe to run again.
alter table public.activity drop constraint if exists activity_kind_check;
alter table public.activity add constraint activity_kind_check check (kind in ('workout', 'badge', 'program', 'record', 'plan'));
