-- Made by members + Sent to me (owner, Dec 15). Safe to run twice. Neon Console → SQL Editor → paste → Run.
--
-- Made by members: a shelf on Workouts of things members chose to share with everyone. Privacy rule (owner, Dec 12):
-- nothing goes on it unless its maker taps "Share with members", and only the item and their first name show. Never
-- their history, journal, body numbers or anything else. Every new item waits for an admin to approve it; any
-- member can Report one, which hides it at once until an admin looks again.
--
-- Sent to me: sending to a friend already exists (assignments). `item` lets a send carry anything the app can share
-- (a few exercises, a plan, a collection), not only workouts.

alter table public.assignments add column if not exists item jsonb;

create table if not exists public.member_items (
  id uuid primary key default gen_random_uuid(),
  author_id uuid references public.profiles (id) on delete cascade,
  from_name text not null check (length(from_name) between 1 and 40),   -- first name only
  title text not null check (length(title) between 1 and 80),
  kind text not null check (kind in ('w', 'm', 'c', 'x')),             -- workout, plan, collection, exercises
  item jsonb not null check (octet_length(item::text) <= 200000),        -- the same payload as a share link
  status text not null default 'pending' check (status in ('pending', 'approved', 'hidden')),
  saves int not null default 0,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
create index if not exists member_items_shelf_idx on public.member_items (status, created_at desc);
alter table public.member_items enable row level security;

create table if not exists public.member_reports (
  item_id uuid not null references public.member_items (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  reason text not null default '' check (length(reason) <= 200),
  created_at timestamptz not null default now(),
  primary key (item_id, user_id)
);
alter table public.member_reports enable row level security;

-- Approved items for everyone signed in; your own in any state; admins see all.
drop policy if exists "members see" on public.member_items;
create policy "members see" on public.member_items for select to authenticated
  using (status = 'approved' or author_id = public.uid() or public.is_admin());
-- You can only share as yourself, and it always starts waiting for approval.
drop policy if exists "members share" on public.member_items;
create policy "members share" on public.member_items for insert to authenticated
  with check (author_id = public.uid() and public.is_active() and status = 'pending' and saves = 0 and reviewed_at is null);
-- Only admins change an item (approve or hide). Makers take theirs down by deleting it.
drop policy if exists "members review" on public.member_items;
create policy "members review" on public.member_items for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists "members take down" on public.member_items;
create policy "members take down" on public.member_items for delete to authenticated
  using (author_id = public.uid() or public.is_admin());

-- Reports: anyone signed in reports an item they can see, once; only admins read them.
drop policy if exists "reports add" on public.member_reports;
create policy "reports add" on public.member_reports for insert to authenticated
  with check (user_id = public.uid() and public.is_active()
    and exists (select 1 from public.member_items i where i.id = item_id and i.status = 'approved'));
drop policy if exists "reports see" on public.member_reports;
create policy "reports see" on public.member_reports for select to authenticated using (public.is_admin());
drop policy if exists "reports clear" on public.member_reports;
create policy "reports clear" on public.member_reports for delete to authenticated using (public.is_admin());

-- A report hides the item right away, until an admin approves it again.
create or replace function public.hide_reported() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  update public.member_items set status = 'hidden' where id = new.item_id and status = 'approved';
  return new;
end $$;
drop trigger if exists member_reports_hide on public.member_reports;
create trigger member_reports_hide after insert on public.member_reports for each row execute function public.hide_reported();

-- Count a save without letting anyone edit the row.
create or replace function public.count_member_save(iid uuid) returns void
language sql security definer set search_path = public, pg_temp as $$
  update public.member_items set saves = saves + 1 where id = iid and status = 'approved' and public.is_active();
$$;

grant select, insert, update, delete on public.member_items to authenticated;
grant select, insert, delete on public.member_reports to authenticated;
revoke execute on function public.hide_reported() from public;
revoke execute on function public.count_member_save(uuid) from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anonymous') then
    execute 'revoke all on public.member_items, public.member_reports from anonymous';
    execute 'revoke execute on function public.count_member_save(uuid) from anonymous';
  end if;
end $$;
grant execute on function public.count_member_save(uuid) to authenticated;
