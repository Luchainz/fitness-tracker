-- GIDDIT backend in its own schema, `giddit`, inside the DJ app's Supabase database (docs/BACKEND_HANDOFF.md).
-- Replaces supabase/legacy-public/0001–0003 (same tables, columns, policies and functions, moved and hardened).
--
-- How to run: Supabase → SQL Editor → New query → paste this whole file → Run. Take the backup in
-- BACKEND_HANDOFF step 3 first. Safe to run twice. Never use `supabase db push/reset` on this database.
--
-- Hard rules this file keeps (BACKEND_HANDOFF §3):
--   * Every object is created in `giddit`. Nothing in `public` or any other schema is created, changed or granted.
--     (No `create extension` either: gen_random_uuid() is built into Postgres.)
--   * No trigger on auth.users and no copy of existing logins. A person gets a GIDDIT profile the first time they
--     open GIDDIT signed in, through giddit.ensure_profile().
--   * auth.users is only read, inside ensure_profile(), and only the caller's own row.
--
-- Afterwards (once): Project Settings → Data API → Exposed schemas → add `giddit` (keep what's there).
-- Make yourself the first admin, with your own email:
--   update giddit.profiles set role = 'admin' where lower(email) = lower('you@example.com');

create schema if not exists giddit;

-- Who may use the schema. Tables and functions get their own grants at the bottom of this file.
grant usage on schema giddit to anon, authenticated, service_role;
alter default privileges in schema giddit grant all on tables to service_role;
alter default privileges in schema giddit revoke execute on functions from public;
alter default privileges in schema giddit grant execute on functions to service_role;

-- People ---------------------------------------------------------------------------------------------------------
-- One row per person who opened GIDDIT. The login itself (auth.users) is shared with the DJ app and never touched;
-- deleting this row deletes all of that person's GIDDIT data and nothing else.
create table if not exists giddit.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  first_name text not null default '',
  last_name text not null default '',
  send_as text not null default '',
  color text not null default '#5BA8FF',
  who_sees text not null default 'friends' check (who_sees in ('me', 'friends', 'friends_coach')),
  streak int not null default 0,
  last_workout text not null default '',
  last_active timestamptz,
  created_at timestamptz not null default now(),
  role text not null default 'member' check (role in ('member', 'admin')),
  status text not null default 'active' check (status in ('active', 'off', 'invited')),
  provider text not null default 'email',
  notify jsonb not null default '{"reminders":true,"sent":true,"requests":true,"cheers":true,"tips":false}',
  -- What friends may see (BACKEND_HANDOFF §5 item 3). Added now so the schema doesn't change twice; the app
  -- starts filling them in with that item.
  share_history boolean not null default true,
  share_badges boolean not null default true,
  share_plans boolean not null default true
);
create index if not exists profiles_email_idx on giddit.profiles (lower(email));
alter table giddit.profiles enable row level security;

-- True when the caller has a GIDDIT profile that an admin hasn't turned off. Every policy that lets people write
-- requires it, so "turn off" works without banning the shared login.
create or replace function giddit.is_active() returns boolean
language sql stable security definer set search_path = giddit, pg_temp as $$
  select exists (select 1 from giddit.profiles where id = auth.uid() and status <> 'off');
$$;

create or replace function giddit.is_admin() returns boolean
language sql stable security definer set search_path = giddit, pg_temp as $$
  select exists (select 1 from giddit.profiles where id = auth.uid() and role = 'admin' and status = 'active');
$$;

-- Everyone signed in may read the public parts of a profile (not the email); you may change your own.
drop policy if exists "profiles read" on giddit.profiles;
create policy "profiles read" on giddit.profiles for select to authenticated using (true);
drop policy if exists "profiles update own" on giddit.profiles;
create policy "profiles update own" on giddit.profiles for update to authenticated
  using (id = auth.uid() and giddit.is_active()) with check (id = auth.uid());

-- Your own data, synced across your devices (workouts, journal, goals, routines…). Only you can read it.
create table if not exists giddit.user_data (
  user_id uuid primary key references giddit.profiles (id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table giddit.user_data enable row level security;
drop policy if exists "user_data read own" on giddit.user_data;
create policy "user_data read own" on giddit.user_data for select to authenticated using (user_id = auth.uid());
drop policy if exists "user_data add own" on giddit.user_data;
create policy "user_data add own" on giddit.user_data for insert to authenticated with check (user_id = auth.uid() and giddit.is_active());
drop policy if exists "user_data change own" on giddit.user_data;
create policy "user_data change own" on giddit.user_data for update to authenticated
  using (user_id = auth.uid() and giddit.is_active()) with check (user_id = auth.uid());
drop policy if exists "user_data delete own" on giddit.user_data;
create policy "user_data delete own" on giddit.user_data for delete to authenticated using (user_id = auth.uid() and giddit.is_active());

-- Friends --------------------------------------------------------------------------------------------------------
create table if not exists giddit.friend_requests (
  id uuid primary key default gen_random_uuid(),
  from_id uuid not null references giddit.profiles (id) on delete cascade,
  to_id uuid references giddit.profiles (id) on delete cascade,
  to_email text,
  how text not null default 'email' check (how in ('email', 'link')),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  check (to_id is not null or to_email is not null)
);
alter table giddit.friend_requests enable row level security;
drop policy if exists "requests see mine" on giddit.friend_requests;
create policy "requests see mine" on giddit.friend_requests for select to authenticated using (from_id = auth.uid() or to_id = auth.uid());
drop policy if exists "requests send" on giddit.friend_requests;
create policy "requests send" on giddit.friend_requests for insert to authenticated
  with check (from_id = auth.uid() and coalesce(to_id, '00000000-0000-0000-0000-000000000000') <> auth.uid() and giddit.is_active());
drop policy if exists "requests answer" on giddit.friend_requests;
create policy "requests answer" on giddit.friend_requests for update to authenticated
  using (to_id = auth.uid() and giddit.is_active()) with check (to_id = auth.uid());
drop policy if exists "requests cancel" on giddit.friend_requests;
create policy "requests cancel" on giddit.friend_requests for delete to authenticated using (from_id = auth.uid() and giddit.is_active());

create table if not exists giddit.friendships (
  user_id uuid not null references giddit.profiles (id) on delete cascade,
  friend_id uuid not null references giddit.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, friend_id)
);
alter table giddit.friendships enable row level security;
drop policy if exists "friendships mine" on giddit.friendships;
create policy "friendships mine" on giddit.friendships for select to authenticated using (user_id = auth.uid());

create or replace function giddit.are_friends(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = giddit, pg_temp as $$
  select exists (select 1 from giddit.friendships where user_id = a and friend_id = b);
$$;

-- Accept a request: both people become friends.
create or replace function giddit.accept_friend_request(request_id uuid) returns void
language plpgsql security definer set search_path = giddit, pg_temp as $$
declare r giddit.friend_requests;
begin
  if not giddit.is_active() then raise exception 'Your GIDDIT account is turned off'; end if;
  select * into r from giddit.friend_requests where id = request_id and to_id = auth.uid() and status = 'pending';
  if not found then raise exception 'No such request'; end if;
  update giddit.friend_requests set status = 'accepted' where id = request_id;
  insert into giddit.friendships (user_id, friend_id) values (r.from_id, r.to_id), (r.to_id, r.from_id) on conflict do nothing;
end $$;

create or replace function giddit.remove_friend(other uuid) returns void
language plpgsql security definer set search_path = giddit, pg_temp as $$
begin
  if not giddit.is_active() then raise exception 'Your GIDDIT account is turned off'; end if;
  delete from giddit.friendships where (user_id = auth.uid() and friend_id = other) or (user_id = other and friend_id = auth.uid());
end $$;

-- Find someone by their exact email (never lists people). Only people who use GIDDIT are found.
create or replace function giddit.find_profile_by_email(e text)
returns table (id uuid, first_name text, last_name text, color text)
language sql stable security definer set search_path = giddit, pg_temp as $$
  select p.id, p.first_name, p.last_name, p.color from giddit.profiles p
  where lower(p.email) = lower(trim(e)) and p.id <> auth.uid() and p.status <> 'off' limit 1;
$$;

-- What friends see: finished workouts, badges, programs started, records, plans (never journal or weight).
create table if not exists giddit.activity (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references giddit.profiles (id) on delete cascade,
  kind text not null constraint activity_kind_check check (kind in ('workout', 'badge', 'program', 'record', 'plan')),
  title text not null,
  detail text not null default '',
  day date not null,
  ref text,
  created_at timestamptz not null default now(),
  unique (user_id, kind, ref)
);
alter table giddit.activity enable row level security;
drop policy if exists "activity read own" on giddit.activity;
create policy "activity read own" on giddit.activity for select to authenticated using (user_id = auth.uid());
drop policy if exists "activity add own" on giddit.activity;
create policy "activity add own" on giddit.activity for insert to authenticated with check (user_id = auth.uid() and giddit.is_active());
drop policy if exists "activity change own" on giddit.activity;
create policy "activity change own" on giddit.activity for update to authenticated
  using (user_id = auth.uid() and giddit.is_active()) with check (user_id = auth.uid());
drop policy if exists "activity delete own" on giddit.activity;
create policy "activity delete own" on giddit.activity for delete to authenticated using (user_id = auth.uid() and giddit.is_active());
drop policy if exists "activity friends" on giddit.activity;
create policy "activity friends" on giddit.activity for select to authenticated using (
  giddit.are_friends(auth.uid(), user_id)
  and exists (select 1 from giddit.profiles p where p.id = user_id and p.who_sees in ('friends', 'friends_coach'))
);

create table if not exists giddit.cheers (
  activity_id uuid not null references giddit.activity (id) on delete cascade,
  user_id uuid not null references giddit.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (activity_id, user_id)
);
alter table giddit.cheers enable row level security;
drop policy if exists "cheers see" on giddit.cheers;
create policy "cheers see" on giddit.cheers for select to authenticated using (exists (select 1 from giddit.activity a where a.id = activity_id));
drop policy if exists "cheers give" on giddit.cheers;
create policy "cheers give" on giddit.cheers for insert to authenticated
  with check (user_id = auth.uid() and giddit.is_active() and exists (select 1 from giddit.activity a where a.id = activity_id));
drop policy if exists "cheers take back" on giddit.cheers;
create policy "cheers take back" on giddit.cheers for delete to authenticated using (user_id = auth.uid() and giddit.is_active());

-- Sending workouts (3.13, 3.14) ----------------------------------------------------------------------------------
-- Deleting an account keeps workouts already sent to other people (3.22 step 9), so the sender goes to null.
create table if not exists giddit.assignments (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid references giddit.profiles (id) on delete set null,
  from_name text not null,
  day date not null,
  options jsonb not null,          -- 1–4 workouts: [{ name, kind, blocks }]
  mixing boolean not null default true,
  meals jsonb not null default '[]',
  note text not null default '',
  created_at timestamptz not null default now()
);
create table if not exists giddit.assignment_recipients (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references giddit.assignments (id) on delete cascade,
  receiver_id uuid references giddit.profiles (id) on delete cascade,
  receiver_email text,
  status text not null default 'pending' check (status in ('pending', 'your_pick', 'accepted', 'in_progress', 'completed', 'declined')),
  picks jsonb not null default '[]', -- what they chose: [{ name, day, time, from }]
  updated_at timestamptz not null default now(),
  check (receiver_id is not null or receiver_email is not null)
);
create index if not exists assignment_recipients_email_idx on giddit.assignment_recipients (lower(receiver_email)) where receiver_id is null;
create index if not exists friend_requests_email_idx on giddit.friend_requests (lower(to_email)) where to_id is null;
alter table giddit.assignments enable row level security;
alter table giddit.assignment_recipients enable row level security;

create or replace function giddit.is_sender(aid uuid) returns boolean
language sql stable security definer set search_path = giddit, pg_temp as $$
  select exists (select 1 from giddit.assignments where id = aid and sender_id = auth.uid());
$$;
create or replace function giddit.is_recipient(aid uuid) returns boolean
language sql stable security definer set search_path = giddit, pg_temp as $$
  select exists (select 1 from giddit.assignment_recipients where assignment_id = aid and receiver_id = auth.uid());
$$;

drop policy if exists "assignments see" on giddit.assignments;
create policy "assignments see" on giddit.assignments for select to authenticated using (sender_id = auth.uid() or giddit.is_recipient(id));
drop policy if exists "assignments send" on giddit.assignments;
create policy "assignments send" on giddit.assignments for insert to authenticated with check (sender_id = auth.uid() and giddit.is_active());
drop policy if exists "assignments delete" on giddit.assignments;
create policy "assignments delete" on giddit.assignments for delete to authenticated using (sender_id = auth.uid() and giddit.is_active());

drop policy if exists "recipients see" on giddit.assignment_recipients;
create policy "recipients see" on giddit.assignment_recipients for select to authenticated using (receiver_id = auth.uid() or giddit.is_sender(assignment_id));
drop policy if exists "recipients add" on giddit.assignment_recipients;
create policy "recipients add" on giddit.assignment_recipients for insert to authenticated with check (
  giddit.is_active() and giddit.is_sender(assignment_id) and (receiver_id is null or giddit.are_friends(auth.uid(), receiver_id))
);
drop policy if exists "recipients update" on giddit.assignment_recipients;
create policy "recipients update" on giddit.assignment_recipients for update to authenticated
  using (receiver_id = auth.uid() and giddit.is_active()) with check (receiver_id = auth.uid());

-- Train together: a block one person logged with a friend. The friend's copy (their own sets) is put on their
-- calendar the next time their app syncs; the comparison is kept on both sides.
create table if not exists giddit.shared_blocks (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references giddit.profiles (id) on delete set null,
  friend_id uuid not null references giddit.profiles (id) on delete cascade,
  from_name text not null,
  day date not null,
  workout_name text not null default '',
  kind text not null default '',
  block jsonb not null,      -- the block with the FRIEND's sets as its sets, and the owner's sets as the partner
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table giddit.shared_blocks enable row level security;
drop policy if exists "shared see" on giddit.shared_blocks;
create policy "shared see" on giddit.shared_blocks for select to authenticated using (owner_id = auth.uid() or friend_id = auth.uid());
drop policy if exists "shared add" on giddit.shared_blocks;
create policy "shared add" on giddit.shared_blocks for insert to authenticated
  with check (owner_id = auth.uid() and giddit.is_active() and giddit.are_friends(auth.uid(), friend_id));
drop policy if exists "shared change" on giddit.shared_blocks;
create policy "shared change" on giddit.shared_blocks for update to authenticated
  using (owner_id = auth.uid() and giddit.is_active()) with check (owner_id = auth.uid() and giddit.are_friends(auth.uid(), friend_id));
drop policy if exists "shared take back" on giddit.shared_blocks;
create policy "shared take back" on giddit.shared_blocks for delete to authenticated using (owner_id = auth.uid() and giddit.is_active());

-- Push notifications: one row per device that said yes. Only the owner sees theirs; the server sends with the
-- service key.
create table if not exists giddit.push_subscriptions (
  endpoint text primary key,
  user_id uuid not null references giddit.profiles (id) on delete cascade,
  sub jsonb not null,
  created_at timestamptz not null default now()
);
alter table giddit.push_subscriptions enable row level security;
drop policy if exists "push read own" on giddit.push_subscriptions;
create policy "push read own" on giddit.push_subscriptions for select to authenticated using (user_id = auth.uid());
drop policy if exists "push add own" on giddit.push_subscriptions;
create policy "push add own" on giddit.push_subscriptions for insert to authenticated with check (user_id = auth.uid() and giddit.is_active());
drop policy if exists "push change own" on giddit.push_subscriptions;
create policy "push change own" on giddit.push_subscriptions for update to authenticated
  using (user_id = auth.uid() and giddit.is_active()) with check (user_id = auth.uid());
drop policy if exists "push delete own" on giddit.push_subscriptions;
-- Removing your own device stays allowed when turned off, so the app can clean up after itself.
create policy "push delete own" on giddit.push_subscriptions for delete to authenticated using (user_id = auth.uid());

-- Opening GIDDIT signed in ----------------------------------------------------------------------------------------
-- Called by the app right after every sign-in and before the first sync (src/lib/account.ts). For the caller only:
-- makes their profile if it's missing (an invited profile becomes active), hands over friend requests and workouts
-- sent to their email before they joined, marks them active, and returns their row.
-- This replaces the old trigger on auth.users, which would have fired for every DJ app sign-up too.
create or replace function giddit.ensure_profile() returns giddit.profiles
language plpgsql security definer set search_path = giddit, pg_temp as $$
declare
  me uuid := auth.uid();
  u record;
  p giddit.profiles;
begin
  if me is null then raise exception 'Sign in first'; end if;
  select id, email, raw_user_meta_data as meta, raw_app_meta_data as app into u from auth.users where id = me;
  if not found then raise exception 'No such login'; end if;

  insert into giddit.profiles (id, email, first_name, last_name, provider, status, last_active)
  values (u.id, u.email,
          coalesce(u.meta ->> 'first_name', split_part(coalesce(u.meta ->> 'full_name', u.meta ->> 'name', ''), ' ', 1), ''),
          coalesce(u.meta ->> 'last_name', ''),
          coalesce(u.app ->> 'provider', 'email'),
          'active', now())
  on conflict (id) do update set
    email = excluded.email,
    provider = excluded.provider,
    status = case when giddit.profiles.status = 'invited' then 'active' else giddit.profiles.status end,
    last_active = now()
  returning * into p;

  if u.email is not null then
    update giddit.friend_requests set to_id = me where to_id is null and lower(to_email) = lower(u.email) and from_id <> me;
    update giddit.assignment_recipients set receiver_id = me where receiver_id is null and lower(receiver_email) = lower(u.email);
  end if;
  return p;
end $$;

-- Admin invites (server only) -------------------------------------------------------------------------------------
-- The login id for an email, or null. Lets the admin route tell "already has a login (e.g. from the DJ app)" apart
-- from "new person" without listing every login. Read-only; only the server's service role may run it.
create or replace function giddit.login_id_for_email(e text) returns uuid
language sql stable security definer set search_path = giddit, pg_temp as $$
  select id from auth.users where lower(email) = lower(trim(e)) limit 1;
$$;

-- Grants ----------------------------------------------------------------------------------------------------------
-- Tables: signed-in people get what the policies above allow; anon gets nothing; the server's service role gets all.
revoke all on all tables in schema giddit from anon, authenticated;
grant select (id, first_name, last_name, send_as, color, who_sees, streak, last_workout, last_active, role, status, provider)
  on giddit.profiles to authenticated;
grant update (first_name, last_name, send_as, color, who_sees, streak, last_workout, last_active, notify,
              share_history, share_badges, share_plans)
  on giddit.profiles to authenticated;
grant select, insert, update, delete on giddit.user_data, giddit.friend_requests, giddit.activity, giddit.cheers,
  giddit.assignments, giddit.assignment_recipients, giddit.shared_blocks, giddit.push_subscriptions to authenticated;
grant select on giddit.friendships to authenticated;
grant all on all tables in schema giddit to service_role;

-- Functions: Postgres lets everyone run a new function unless told otherwise; only signed-in people may here.
revoke execute on all functions in schema giddit from public, anon;
grant execute on function giddit.is_active(), giddit.is_admin(), giddit.are_friends(uuid, uuid),
  giddit.accept_friend_request(uuid), giddit.remove_friend(uuid), giddit.find_profile_by_email(text),
  giddit.is_sender(uuid), giddit.is_recipient(uuid), giddit.ensure_profile() to authenticated;
grant execute on all functions in schema giddit to service_role;
