-- GIDDIT's database, for its own Neon project (Neon Postgres + Neon Auth + Neon Data API). docs/NEON_SETUP.md.
-- Same tables, columns, privacy rules and functions as the old Supabase files (db/legacy-supabase/0001–0003).
--
-- How to run: Neon Console → your GIDDIT project → SQL Editor → paste this whole file → Run. Turn on Neon Auth and
-- the Data API first (the file reads Neon Auth's own tables). Safe to run twice.
--
-- How it fits Neon:
--   * Logins live in Neon Auth's own schema, neon_auth. This file only reads it (the caller's own row, inside
--     ensure_profile) and never changes it.
--   * The phone talks to the database through the Data API as the `authenticated` role; row-level security below
--     decides what each person may read or change. public.uid() is the signed-in person's id (from Neon Auth's JWT).
--   * Server routes connect with DATABASE_URL (the database owner), which bypasses these policies; every route checks
--     who is calling first.
--   * A person gets a GIDDIT profile the first time they open GIDDIT signed in, through public.ensure_profile().
--
-- Make yourself the first admin afterwards, with your own email:
--   update public.profiles set role = 'admin' where lower(email) = lower('you@example.com');

-- The signed-in person's id, or null when signed out. Neon's auth.user_id() gives the JWT `sub` as text.
create or replace function public.uid() returns uuid
language sql stable as $$
  select nullif(auth.user_id(), '')::uuid;
$$;

alter default privileges in schema public revoke execute on functions from public;

-- People ---------------------------------------------------------------------------------------------------------
-- One row per person who opened GIDDIT. The login itself is Neon Auth's (neon_auth."user"); deleting a login deletes
-- this row and, through the cascades below, all of that person's GIDDIT data.
create table if not exists public.profiles (
  id uuid primary key references neon_auth."user" (id) on delete cascade,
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
create index if not exists profiles_email_idx on public.profiles (lower(email));
alter table public.profiles enable row level security;

-- True when the caller has a GIDDIT profile that an admin hasn't turned off. Every policy that lets people write
-- requires it, so "turn off" works without touching the login.
create or replace function public.is_active() returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from public.profiles where id = public.uid() and status <> 'off');
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from public.profiles where id = public.uid() and role = 'admin' and status = 'active');
$$;

-- Everyone signed in may read the public parts of a profile (not the email); you may change your own.
drop policy if exists "profiles read" on public.profiles;
create policy "profiles read" on public.profiles for select to authenticated using (true);
drop policy if exists "profiles update own" on public.profiles;
create policy "profiles update own" on public.profiles for update to authenticated
  using (id = public.uid() and public.is_active()) with check (id = public.uid());

-- Your own data, synced across your devices (workouts, journal, goals, routines…). Only you can read it.
create table if not exists public.user_data (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.user_data enable row level security;
drop policy if exists "user_data read own" on public.user_data;
create policy "user_data read own" on public.user_data for select to authenticated using (user_id = public.uid());
drop policy if exists "user_data add own" on public.user_data;
create policy "user_data add own" on public.user_data for insert to authenticated with check (user_id = public.uid() and public.is_active());
drop policy if exists "user_data change own" on public.user_data;
create policy "user_data change own" on public.user_data for update to authenticated
  using (user_id = public.uid() and public.is_active()) with check (user_id = public.uid());
drop policy if exists "user_data delete own" on public.user_data;
create policy "user_data delete own" on public.user_data for delete to authenticated using (user_id = public.uid() and public.is_active());

-- Friends --------------------------------------------------------------------------------------------------------
create table if not exists public.friend_requests (
  id uuid primary key default gen_random_uuid(),
  from_id uuid not null references public.profiles (id) on delete cascade,
  to_id uuid references public.profiles (id) on delete cascade,
  to_email text,
  how text not null default 'email' check (how in ('email', 'link')),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  check (to_id is not null or to_email is not null)
);
alter table public.friend_requests enable row level security;
drop policy if exists "requests see mine" on public.friend_requests;
create policy "requests see mine" on public.friend_requests for select to authenticated using (from_id = public.uid() or to_id = public.uid());
drop policy if exists "requests send" on public.friend_requests;
create policy "requests send" on public.friend_requests for insert to authenticated
  with check (from_id = public.uid() and coalesce(to_id, '00000000-0000-0000-0000-000000000000') <> public.uid() and public.is_active());
drop policy if exists "requests answer" on public.friend_requests;
create policy "requests answer" on public.friend_requests for update to authenticated
  using (to_id = public.uid() and public.is_active()) with check (to_id = public.uid());
drop policy if exists "requests cancel" on public.friend_requests;
create policy "requests cancel" on public.friend_requests for delete to authenticated using (from_id = public.uid() and public.is_active());

create table if not exists public.friendships (
  user_id uuid not null references public.profiles (id) on delete cascade,
  friend_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, friend_id)
);
alter table public.friendships enable row level security;
drop policy if exists "friendships mine" on public.friendships;
create policy "friendships mine" on public.friendships for select to authenticated using (user_id = public.uid());

create or replace function public.are_friends(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from public.friendships where user_id = a and friend_id = b);
$$;

-- Accept a request: both people become friends.
create or replace function public.accept_friend_request(request_id uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare r public.friend_requests;
begin
  if not public.is_active() then raise exception 'Your GIDDIT account is turned off'; end if;
  select * into r from public.friend_requests where id = request_id and to_id = public.uid() and status = 'pending';
  if not found then raise exception 'No such request'; end if;
  update public.friend_requests set status = 'accepted' where id = request_id;
  insert into public.friendships (user_id, friend_id) values (r.from_id, r.to_id), (r.to_id, r.from_id) on conflict do nothing;
end $$;

create or replace function public.remove_friend(other uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.is_active() then raise exception 'Your GIDDIT account is turned off'; end if;
  delete from public.friendships where (user_id = public.uid() and friend_id = other) or (user_id = other and friend_id = public.uid());
end $$;

-- Find someone by their exact email (never lists people).
create or replace function public.find_profile_by_email(e text)
returns table (id uuid, first_name text, last_name text, color text)
language sql stable security definer set search_path = public, pg_temp as $$
  select p.id, p.first_name, p.last_name, p.color from public.profiles p
  where lower(p.email) = lower(trim(e)) and p.id <> public.uid() and p.status <> 'off' limit 1;
$$;

-- What friends see: finished workouts, badges, programs started, records, plans (never journal or weight).
create table if not exists public.activity (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null constraint activity_kind_check check (kind in ('workout', 'badge', 'program', 'record', 'plan')),
  title text not null,
  detail text not null default '',
  day date not null,
  ref text,
  created_at timestamptz not null default now(),
  unique (user_id, kind, ref)
);
alter table public.activity enable row level security;
drop policy if exists "activity read own" on public.activity;
create policy "activity read own" on public.activity for select to authenticated using (user_id = public.uid());
drop policy if exists "activity add own" on public.activity;
create policy "activity add own" on public.activity for insert to authenticated with check (user_id = public.uid() and public.is_active());
drop policy if exists "activity change own" on public.activity;
create policy "activity change own" on public.activity for update to authenticated
  using (user_id = public.uid() and public.is_active()) with check (user_id = public.uid());
drop policy if exists "activity delete own" on public.activity;
create policy "activity delete own" on public.activity for delete to authenticated using (user_id = public.uid() and public.is_active());
drop policy if exists "activity friends" on public.activity;
create policy "activity friends" on public.activity for select to authenticated using (
  public.are_friends(public.uid(), user_id)
  and exists (select 1 from public.profiles p where p.id = user_id and p.who_sees in ('friends', 'friends_coach'))
);

create table if not exists public.cheers (
  activity_id uuid not null references public.activity (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (activity_id, user_id)
);
alter table public.cheers enable row level security;
drop policy if exists "cheers see" on public.cheers;
create policy "cheers see" on public.cheers for select to authenticated using (exists (select 1 from public.activity a where a.id = activity_id));
drop policy if exists "cheers give" on public.cheers;
create policy "cheers give" on public.cheers for insert to authenticated
  with check (user_id = public.uid() and public.is_active() and exists (select 1 from public.activity a where a.id = activity_id));
drop policy if exists "cheers take back" on public.cheers;
create policy "cheers take back" on public.cheers for delete to authenticated using (user_id = public.uid() and public.is_active());

-- Sending workouts (3.13, 3.14) ----------------------------------------------------------------------------------
-- Deleting an account keeps workouts already sent to other people (3.22 step 9), so the sender goes to null.
create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid references public.profiles (id) on delete set null,
  from_name text not null,
  day date not null,
  options jsonb not null,          -- 1–4 workouts: [{ name, kind, blocks }]
  mixing boolean not null default true,
  meals jsonb not null default '[]',
  note text not null default '',
  created_at timestamptz not null default now()
);
create table if not exists public.assignment_recipients (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments (id) on delete cascade,
  receiver_id uuid references public.profiles (id) on delete cascade,
  receiver_email text,
  status text not null default 'pending' check (status in ('pending', 'your_pick', 'accepted', 'in_progress', 'completed', 'declined')),
  picks jsonb not null default '[]', -- what they chose: [{ name, day, time, from }]
  updated_at timestamptz not null default now(),
  check (receiver_id is not null or receiver_email is not null)
);
create index if not exists assignment_recipients_email_idx on public.assignment_recipients (lower(receiver_email)) where receiver_id is null;
create index if not exists friend_requests_email_idx on public.friend_requests (lower(to_email)) where to_id is null;
alter table public.assignments enable row level security;
alter table public.assignment_recipients enable row level security;

create or replace function public.is_sender(aid uuid) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from public.assignments where id = aid and sender_id = public.uid());
$$;
create or replace function public.is_recipient(aid uuid) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from public.assignment_recipients where assignment_id = aid and receiver_id = public.uid());
$$;

drop policy if exists "assignments see" on public.assignments;
create policy "assignments see" on public.assignments for select to authenticated using (sender_id = public.uid() or public.is_recipient(id));
drop policy if exists "assignments send" on public.assignments;
create policy "assignments send" on public.assignments for insert to authenticated with check (sender_id = public.uid() and public.is_active());
drop policy if exists "assignments delete" on public.assignments;
create policy "assignments delete" on public.assignments for delete to authenticated using (sender_id = public.uid() and public.is_active());

drop policy if exists "recipients see" on public.assignment_recipients;
create policy "recipients see" on public.assignment_recipients for select to authenticated using (receiver_id = public.uid() or public.is_sender(assignment_id));
drop policy if exists "recipients add" on public.assignment_recipients;
create policy "recipients add" on public.assignment_recipients for insert to authenticated with check (
  public.is_active() and public.is_sender(assignment_id) and (receiver_id is null or public.are_friends(public.uid(), receiver_id))
);
drop policy if exists "recipients update" on public.assignment_recipients;
create policy "recipients update" on public.assignment_recipients for update to authenticated
  using (receiver_id = public.uid() and public.is_active()) with check (receiver_id = public.uid());

-- Train together: a block one person logged with a friend. The friend's copy (their own sets) is put on their
-- calendar the next time their app syncs; the comparison is kept on both sides.
create table if not exists public.shared_blocks (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references public.profiles (id) on delete set null,
  friend_id uuid not null references public.profiles (id) on delete cascade,
  from_name text not null,
  day date not null,
  workout_name text not null default '',
  kind text not null default '',
  block jsonb not null,      -- the block with the FRIEND's sets as its sets, and the owner's sets as the partner
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.shared_blocks enable row level security;
drop policy if exists "shared see" on public.shared_blocks;
create policy "shared see" on public.shared_blocks for select to authenticated using (owner_id = public.uid() or friend_id = public.uid());
drop policy if exists "shared add" on public.shared_blocks;
create policy "shared add" on public.shared_blocks for insert to authenticated
  with check (owner_id = public.uid() and public.is_active() and public.are_friends(public.uid(), friend_id));
drop policy if exists "shared change" on public.shared_blocks;
create policy "shared change" on public.shared_blocks for update to authenticated
  using (owner_id = public.uid() and public.is_active()) with check (owner_id = public.uid() and public.are_friends(public.uid(), friend_id));
drop policy if exists "shared take back" on public.shared_blocks;
create policy "shared take back" on public.shared_blocks for delete to authenticated using (owner_id = public.uid() and public.is_active());

-- Push notifications: one row per device that said yes. Only the owner sees theirs; the server sends with the
-- service key.
create table if not exists public.push_subscriptions (
  endpoint text primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  sub jsonb not null,
  created_at timestamptz not null default now()
);
alter table public.push_subscriptions enable row level security;
drop policy if exists "push read own" on public.push_subscriptions;
create policy "push read own" on public.push_subscriptions for select to authenticated using (user_id = public.uid());
drop policy if exists "push add own" on public.push_subscriptions;
create policy "push add own" on public.push_subscriptions for insert to authenticated with check (user_id = public.uid() and public.is_active());
drop policy if exists "push change own" on public.push_subscriptions;
create policy "push change own" on public.push_subscriptions for update to authenticated
  using (user_id = public.uid() and public.is_active()) with check (user_id = public.uid());
drop policy if exists "push delete own" on public.push_subscriptions;
-- Removing your own device stays allowed when turned off, so the app can clean up after itself.
create policy "push delete own" on public.push_subscriptions for delete to authenticated using (user_id = public.uid());

-- Opening GIDDIT signed in ----------------------------------------------------------------------------------------
-- Called by the app right after every sign-in and before the first sync (src/lib/account.ts). For the caller only:
-- makes their profile if it's missing (an invited profile becomes active), hands over friend requests and workouts
-- sent to their email before they joined, marks them active, and returns their row.
create or replace function public.ensure_profile() returns public.profiles
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me uuid := public.uid();
  u record;
  how text;
  p public.profiles;
begin
  if me is null then raise exception 'Sign in first'; end if;
  select id, email, coalesce(name, '') as name into u from neon_auth."user" where id = me;
  if not found then raise exception 'No such login'; end if;
  select "providerId" into how from neon_auth.account where "userId" = me order by "createdAt" limit 1;

  insert into public.profiles (id, email, first_name, last_name, provider, status, last_active)
  values (u.id, u.email,
          split_part(trim(u.name), ' ', 1),
          trim(substr(trim(u.name), length(split_part(trim(u.name), ' ', 1)) + 1)),
          case when how is null or how = 'credential' then 'email' else how end,
          'active', now())
  on conflict (id) do update set
    email = excluded.email,
    provider = excluded.provider,
    status = case when public.profiles.status = 'invited' then 'active' else public.profiles.status end,
    last_active = now()
  returning * into p;

  if u.email is not null then
    update public.friend_requests set to_id = me where to_id is null and lower(to_email) = lower(u.email) and from_id <> me;
    update public.assignment_recipients set receiver_id = me where receiver_id is null and lower(receiver_email) = lower(u.email);
  end if;
  return p;
end $$;

-- Grants ----------------------------------------------------------------------------------------------------------
-- Tables: signed-in people get what the policies above allow; signed-out requests (`anonymous`) get nothing.
grant usage on schema public to authenticated;
revoke all on all tables in schema public from anonymous, authenticated;
grant select (id, first_name, last_name, send_as, color, who_sees, streak, last_workout, last_active, role, status, provider)
  on public.profiles to authenticated;
grant update (first_name, last_name, send_as, color, who_sees, streak, last_workout, last_active, notify,
              share_history, share_badges, share_plans)
  on public.profiles to authenticated;
grant select, insert, update, delete on public.user_data, public.friend_requests, public.activity, public.cheers,
  public.assignments, public.assignment_recipients, public.shared_blocks, public.push_subscriptions to authenticated;
grant select on public.friendships to authenticated;

-- Functions: Postgres lets everyone run a new function unless told otherwise; only signed-in people may here.
revoke execute on all functions in schema public from public, anonymous;
grant execute on function public.uid(), public.is_active(), public.is_admin(), public.are_friends(uuid, uuid),
  public.accept_friend_request(uuid), public.remove_friend(uuid), public.find_profile_by_email(text),
  public.is_sender(uuid), public.is_recipient(uuid), public.ensure_profile() to authenticated;
