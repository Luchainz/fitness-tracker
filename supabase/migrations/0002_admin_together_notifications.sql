-- GIDDIT stage 6: Admin (3.16), Profile + settings (3.22), Train together, push notifications.
-- Run once in Supabase → SQL Editor → New query → paste → Run, after 0001. Safe to run again.
--
-- Make yourself the first admin (once, with your own email):
--   update public.profiles set role = 'admin' where lower(email) = lower('you@example.com');

-- People: role, status, how they sign in, notification switches ------------------------------------------------
alter table public.profiles add column if not exists role text not null default 'member';
alter table public.profiles add column if not exists status text not null default 'active';
alter table public.profiles add column if not exists provider text not null default 'email';
alter table public.profiles add column if not exists notify jsonb not null default '{"reminders":true,"sent":true,"requests":true,"cheers":true,"tips":false}';
do $$ begin
  alter table public.profiles add constraint profiles_role_check check (role in ('member', 'admin'));
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.profiles add constraint profiles_status_check check (status in ('active', 'off', 'invited'));
exception when duplicate_object then null; end $$;

-- People may read role (for the ADMIN badge) and change their own notification switches; never their role or status.
grant select (role, status, provider) on public.profiles to authenticated;
grant update (notify) on public.profiles to authenticated;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin' and status = 'active');
$$;
grant execute on function public.is_admin() to authenticated;

-- Sign-in method comes from the auth record.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, email, first_name, last_name, provider, status)
  values (new.id, new.email,
          coalesce(new.raw_user_meta_data ->> 'first_name', split_part(coalesce(new.raw_user_meta_data ->> 'full_name', ''), ' ', 1), ''),
          coalesce(new.raw_user_meta_data ->> 'last_name', ''),
          coalesce(new.raw_app_meta_data ->> 'provider', 'email'),
          case when new.invited_at is not null and new.last_sign_in_at is null then 'invited' else 'active' end)
  on conflict (id) do nothing;
  update friend_requests set to_id = new.id where to_id is null and lower(to_email) = lower(new.email);
  update assignment_recipients set receiver_id = new.id where receiver_id is null and lower(receiver_email) = lower(new.email);
  return new;
end $$;

update public.profiles p set provider = coalesce(u.raw_app_meta_data ->> 'provider', 'email')
from auth.users u where u.id = p.id and p.provider = 'email' and (u.raw_app_meta_data ->> 'provider') is not null;

-- Deleting an account keeps workouts already sent to other people (3.22 step 9).
alter table public.assignments alter column sender_id drop not null;
alter table public.assignments drop constraint if exists assignments_sender_id_fkey;
alter table public.assignments add constraint assignments_sender_id_fkey foreign key (sender_id) references public.profiles (id) on delete set null;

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
create policy "shared see" on public.shared_blocks for select to authenticated using (owner_id = auth.uid() or friend_id = auth.uid());
drop policy if exists "shared add" on public.shared_blocks;
create policy "shared add" on public.shared_blocks for insert to authenticated with check (owner_id = auth.uid() and public.are_friends(auth.uid(), friend_id));
drop policy if exists "shared change" on public.shared_blocks;
create policy "shared change" on public.shared_blocks for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid() and public.are_friends(auth.uid(), friend_id));
drop policy if exists "shared take back" on public.shared_blocks;
create policy "shared take back" on public.shared_blocks for delete to authenticated using (owner_id = auth.uid());
grant select, insert, update, delete on public.shared_blocks to authenticated;

-- Push notifications: one row per device that said yes. Only the owner sees theirs; the server sends with the
-- service key.
create table if not exists public.push_subscriptions (
  endpoint text primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  sub jsonb not null,
  created_at timestamptz not null default now()
);
alter table public.push_subscriptions enable row level security;
drop policy if exists "push own" on public.push_subscriptions;
create policy "push own" on public.push_subscriptions for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update, delete on public.push_subscriptions to authenticated;
