-- GIDDIT stage 5: accounts, sync, friends, sending workouts.
-- Run once in Supabase → SQL Editor → New query → paste → Run. Safe to run again (it skips what exists).
-- Row-level security everywhere: people read and write their own rows; friends see finished workouts only when
-- the owner's privacy allows; the journal and body weight never leave the owner's own synced data.
-- (docs/schema.sql is the long-term, fully normalised schema; this is the first step toward it. Personal data is
-- synced as one document per person for now, the social parts are proper tables.)

create extension if not exists "pgcrypto";

-- People -------------------------------------------------------------------------------------------------------
create table if not exists public.profiles (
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
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
-- Everyone signed in may read the public parts of a profile (not the email); you may change your own.
revoke all on public.profiles from anon, authenticated;
grant select (id, first_name, last_name, send_as, color, who_sees, streak, last_workout, last_active) on public.profiles to authenticated;
grant update (first_name, last_name, send_as, color, who_sees, streak, last_workout, last_active) on public.profiles to authenticated;
drop policy if exists "profiles read" on public.profiles;
create policy "profiles read" on public.profiles for select to authenticated using (true);
drop policy if exists "profiles update own" on public.profiles;
create policy "profiles update own" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- Your own data, synced across your devices (workouts, journal, goals, routines…). Only you can read it.
create table if not exists public.user_data (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.user_data enable row level security;
drop policy if exists "user_data own" on public.user_data;
create policy "user_data own" on public.user_data for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Friends ------------------------------------------------------------------------------------------------------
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
create policy "requests see mine" on public.friend_requests for select to authenticated using (from_id = auth.uid() or to_id = auth.uid());
drop policy if exists "requests send" on public.friend_requests;
create policy "requests send" on public.friend_requests for insert to authenticated with check (from_id = auth.uid() and coalesce(to_id, '00000000-0000-0000-0000-000000000000') <> auth.uid());
drop policy if exists "requests answer" on public.friend_requests;
create policy "requests answer" on public.friend_requests for update to authenticated using (to_id = auth.uid()) with check (to_id = auth.uid());
drop policy if exists "requests cancel" on public.friend_requests;
create policy "requests cancel" on public.friend_requests for delete to authenticated using (from_id = auth.uid());

create table if not exists public.friendships (
  user_id uuid not null references public.profiles (id) on delete cascade,
  friend_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, friend_id)
);
alter table public.friendships enable row level security;
drop policy if exists "friendships mine" on public.friendships;
create policy "friendships mine" on public.friendships for select to authenticated using (user_id = auth.uid());

create or replace function public.are_friends(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from friendships where user_id = a and friend_id = b);
$$;

-- Accept a request: both people become friends.
create or replace function public.accept_friend_request(request_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare r friend_requests;
begin
  select * into r from friend_requests where id = request_id and to_id = auth.uid() and status = 'pending';
  if not found then raise exception 'No such request'; end if;
  update friend_requests set status = 'accepted' where id = request_id;
  insert into friendships (user_id, friend_id) values (r.from_id, r.to_id), (r.to_id, r.from_id) on conflict do nothing;
end $$;

create or replace function public.remove_friend(other uuid) returns void
language sql security definer set search_path = public as $$
  delete from friendships where (user_id = auth.uid() and friend_id = other) or (user_id = other and friend_id = auth.uid());
$$;

-- Find someone by their exact email (never lists people).
create or replace function public.find_profile_by_email(e text)
returns table (id uuid, first_name text, last_name text, color text)
language sql stable security definer set search_path = public as $$
  select p.id, p.first_name, p.last_name, p.color from profiles p
  where lower(p.email) = lower(trim(e)) and p.id <> auth.uid() limit 1;
$$;

-- What friends see: finished workouts, badges, programs started, records (never journal or weight).
create table if not exists public.activity (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('workout', 'badge', 'program', 'record')),
  title text not null,
  detail text not null default '',
  day date not null,
  ref text,
  created_at timestamptz not null default now(),
  unique (user_id, kind, ref)
);
alter table public.activity enable row level security;
drop policy if exists "activity own" on public.activity;
create policy "activity own" on public.activity for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "activity friends" on public.activity;
create policy "activity friends" on public.activity for select to authenticated using (
  public.are_friends(auth.uid(), user_id)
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
create policy "cheers give" on public.cheers for insert to authenticated with check (user_id = auth.uid() and exists (select 1 from public.activity a where a.id = activity_id));
drop policy if exists "cheers take back" on public.cheers;
create policy "cheers take back" on public.cheers for delete to authenticated using (user_id = auth.uid());

-- Sending workouts (3.13, 3.14) ----------------------------------------------------------------------------------
create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles (id) on delete cascade,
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
alter table public.assignments enable row level security;
alter table public.assignment_recipients enable row level security;

create or replace function public.is_sender(aid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from assignments where id = aid and sender_id = auth.uid());
$$;
create or replace function public.is_recipient(aid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from assignment_recipients where assignment_id = aid and receiver_id = auth.uid());
$$;

drop policy if exists "assignments see" on public.assignments;
create policy "assignments see" on public.assignments for select to authenticated using (sender_id = auth.uid() or public.is_recipient(id));
drop policy if exists "assignments send" on public.assignments;
create policy "assignments send" on public.assignments for insert to authenticated with check (sender_id = auth.uid());
drop policy if exists "assignments delete" on public.assignments;
create policy "assignments delete" on public.assignments for delete to authenticated using (sender_id = auth.uid());

drop policy if exists "recipients see" on public.assignment_recipients;
create policy "recipients see" on public.assignment_recipients for select to authenticated using (receiver_id = auth.uid() or public.is_sender(assignment_id));
drop policy if exists "recipients add" on public.assignment_recipients;
create policy "recipients add" on public.assignment_recipients for insert to authenticated with check (
  public.is_sender(assignment_id) and (receiver_id is null or public.are_friends(auth.uid(), receiver_id))
);
drop policy if exists "recipients update" on public.assignment_recipients;
create policy "recipients update" on public.assignment_recipients for update to authenticated using (receiver_id = auth.uid()) with check (receiver_id = auth.uid());

-- New account: make a profile, and hand over any friend requests or workouts sent to that email before they joined.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, email, first_name, last_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'first_name', split_part(coalesce(new.raw_user_meta_data ->> 'full_name', ''), ' ', 1), ''),
          coalesce(new.raw_user_meta_data ->> 'last_name', ''))
  on conflict (id) do nothing;
  update friend_requests set to_id = new.id where to_id is null and lower(to_email) = lower(new.email);
  update assignment_recipients set receiver_id = new.id where receiver_id is null and lower(receiver_email) = lower(new.email);
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Accounts made before this ran also get a profile.
insert into public.profiles (id, email) select id, email from auth.users on conflict (id) do nothing;

grant execute on function public.are_friends(uuid, uuid), public.accept_friend_request(uuid), public.remove_friend(uuid),
  public.find_profile_by_email(text), public.is_sender(uuid), public.is_recipient(uuid) to authenticated;
grant select, insert, update, delete on public.user_data, public.friend_requests, public.activity, public.cheers,
  public.assignments, public.assignment_recipients to authenticated;
grant select on public.friendships to authenticated;
