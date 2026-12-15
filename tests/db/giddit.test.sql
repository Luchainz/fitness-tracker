-- Checks for db/*.sql. Run through tests/db/run.sh on a throwaway database, never a real one.
\set ON_ERROR_STOP 1
set client_min_messages = warning;

-- Small helpers (in pg_temp, so they vanish with the session and never touch the real schemas).
create function pg_temp.check(ok boolean, what text) returns void language plpgsql as $$
begin
  if ok is not true then raise exception 'FAIL: %', what; end if;
  raise notice 'ok: %', what;
end $$;
-- True when the statement fails (RLS, grants or a raised exception), false when it runs.
create function pg_temp.fails(stmt text) returns boolean language plpgsql as $$
begin
  execute stmt;
  return false;
exception when others then
  return true;
end $$;
set client_min_messages = notice;

-- People: Alice and Bob use GIDDIT, Dee has a login but never opened GIDDIT, Carol joins later after being sent things.
insert into neon_auth."user" (id, email, name) values
  ('00000000-0000-0000-0000-00000000000a', 'alice@example.com', 'Alice A'),
  ('00000000-0000-0000-0000-00000000000b', 'bob@example.com', 'Bob Builder'),
  ('00000000-0000-0000-0000-00000000000c', 'Carol@Example.com', ''),
  ('00000000-0000-0000-0000-00000000000d', 'dee@example.com', '');
insert into neon_auth.account ("userId", "providerId") values
  ('00000000-0000-0000-0000-00000000000a', 'credential'), ('00000000-0000-0000-0000-00000000000b', 'google'),
  ('00000000-0000-0000-0000-00000000000c', 'credential'), ('00000000-0000-0000-0000-00000000000d', 'credential');

select pg_temp.check((select count(*) from public.profiles) = 0, 'a new login gets no GIDDIT profile by itself');

-- Signed out ------------------------------------------------------------------------------------------------------
set role anonymous;
select pg_temp.check(pg_temp.fails('select public.ensure_profile()'), 'signed-out requests cannot run ensure_profile');
select pg_temp.check(pg_temp.fails('select public.are_friends(gen_random_uuid(), gen_random_uuid())'), 'signed-out requests cannot run are_friends');
select pg_temp.check(pg_temp.fails('select * from public.profiles'), 'signed-out requests cannot read profiles');
reset role;

-- Alice opens GIDDIT ----------------------------------------------------------------------------------------------
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
set role authenticated;
select pg_temp.check(pg_temp.fails($$insert into public.user_data (user_id, data) values (public.uid(), '{}')$$),
  'before ensure_profile, nothing can be saved');
select pg_temp.check((select first_name from public.ensure_profile()) = 'Alice', 'ensure_profile makes the profile');
select pg_temp.check((select status from public.ensure_profile()) = 'active', 'ensure_profile is safe to call again');
reset role;
select pg_temp.check((select count(*) from public.profiles where id = '00000000-0000-0000-0000-00000000000a') = 1,
  'signing in twice makes exactly one profile');
set role authenticated;
insert into public.user_data (user_id, data) values (public.uid(), '{"workouts":{}}')
  on conflict (user_id) do update set data = excluded.data, updated_at = now();
select pg_temp.check((select count(*) from public.user_data) = 1, 'Alice saves and reads her own data');
select pg_temp.check(pg_temp.fails($$select email from public.profiles$$), 'emails are not readable');
select pg_temp.check(pg_temp.fails($$update public.profiles set role = 'admin' where id = public.uid()$$), 'nobody can make themselves admin');
-- Alice invites Carol by email and sends her a workout before Carol has joined.
insert into public.friend_requests (from_id, to_email) values (public.uid(), 'carol@example.com');
insert into public.assignments (id, sender_id, from_name, day, options)
  values ('00000000-0000-0000-0000-0000000000f1', public.uid(), 'Alice', current_date, '[{"name":"Legs"}]');
insert into public.assignment_recipients (assignment_id, receiver_email) values ('00000000-0000-0000-0000-0000000000f1', 'carol@example.com');
reset role;

-- Bob opens GIDDIT, cannot see Alice's data ------------------------------------------------------------------------
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
set role authenticated;
select pg_temp.check((select first_name || '/' || provider from public.ensure_profile()) = 'Bob/google', 'name and provider come from Neon Auth');
select pg_temp.check((select count(*) from public.user_data) = 0, 'Bob cannot read Alice''s data');
select pg_temp.check(pg_temp.fails($$insert into public.user_data (user_id, data) values ('00000000-0000-0000-0000-00000000000a', '{}')$$),
  'Bob cannot write Alice''s data');
select pg_temp.check((select count(*) from public.find_profile_by_email('ALICE@example.com')) = 1, 'find by exact email finds GIDDIT people');
select pg_temp.check((select count(*) from public.find_profile_by_email('dee@example.com')) = 0, 'people who never opened GIDDIT are never found');
insert into public.friend_requests (id, from_id, to_id) values ('00000000-0000-0000-0000-0000000000e1', public.uid(), '00000000-0000-0000-0000-00000000000a');
reset role;

-- Alice accepts, friends see each other's activity ---------------------------------------------------------------
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
set role authenticated;
select public.accept_friend_request('00000000-0000-0000-0000-0000000000e1');
insert into public.activity (user_id, kind, title, day, ref) values (public.uid(), 'workout', 'Legs', current_date, 'w:1'),
  (public.uid(), 'plan', 'Push', current_date, 'plan:2');
reset role;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
set role authenticated;
select pg_temp.check(public.are_friends(public.uid(), '00000000-0000-0000-0000-00000000000a'), 'accepting makes them friends');
select pg_temp.check((select count(*) from public.activity) = 2, 'friends see finished workouts and plans');
insert into public.cheers (activity_id, user_id) select id, public.uid() from public.activity where ref = 'w:1';
reset role;

-- Carol joins: what was sent to her email is hers now --------------------------------------------------------------
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000c', false);
set role authenticated;
select public.ensure_profile();
select pg_temp.check((select count(*) from public.friend_requests where to_id = public.uid()) = 1, 'friend requests sent to her email are linked');
select pg_temp.check((select count(*) from public.assignment_recipients where receiver_id = public.uid()) = 1, 'workouts sent to her email are linked');
select pg_temp.check((select count(*) from public.assignments) = 1, 'she can open the workout that was sent');
reset role;

-- Admin turns Bob off (GIDDIT only; his login is untouched) --------------------------------------------------------
update public.profiles set status = 'off' where id = '00000000-0000-0000-0000-00000000000b';
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
set role authenticated;
select pg_temp.check(pg_temp.fails($$insert into public.user_data (user_id, data) values (public.uid(), '{}')$$), 'turned off: cannot save');
select pg_temp.check(pg_temp.fails($$insert into public.friend_requests (from_id, to_email) values (public.uid(), 'x@example.com')$$), 'turned off: cannot add friends');
select pg_temp.check(pg_temp.fails($$select public.remove_friend('00000000-0000-0000-0000-00000000000a')$$), 'turned off: cannot remove friends');
select pg_temp.check((select status from public.ensure_profile()) = 'off', 'signing in again does not turn him back on');
reset role;
update public.profiles set status = 'active' where id = '00000000-0000-0000-0000-00000000000b';

-- An invited profile becomes active on first sign-in ----------------------------------------------------------------
insert into public.profiles (id, email, status) values ('00000000-0000-0000-0000-00000000000d', 'dee@example.com', 'invited');
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000d', false);
set role authenticated;
select pg_temp.check((select status from public.ensure_profile()) = 'active', 'invited becomes active on first sign-in');
reset role;
delete from public.profiles where id = '00000000-0000-0000-0000-00000000000d';

-- Alice deletes her GIDDIT account: all her GIDDIT data goes ---------------------------------------------------------
delete from public.profiles where id = '00000000-0000-0000-0000-00000000000a';
select pg_temp.check((select count(*) from public.user_data where user_id = '00000000-0000-0000-0000-00000000000a') = 0, 'her synced data is gone');
select pg_temp.check((select count(*) from public.activity) = 0, 'her activity and its cheers are gone');
select pg_temp.check((select count(*) from public.friendships) = 0, 'her friendships are gone');
select pg_temp.check((select sender_id is null from public.assignments), 'workouts she sent stay with the people she sent them to');

-- Bob's login is removed in Neon Auth: his GIDDIT profile and data go with it ------------------------------------------
delete from neon_auth."user" where id = '00000000-0000-0000-0000-00000000000b';
select pg_temp.check((select count(*) from public.profiles where id = '00000000-0000-0000-0000-00000000000b') = 0, 'deleting a login deletes its GIDDIT profile');

-- The Data API's default grants are undone: signed-in people only get what the file grants ---------------------------
set role authenticated;
select pg_temp.check(pg_temp.fails($$select email from public.profiles$$), 'emails stay unreadable despite the Data API default grants');
reset role;
select set_config('request.jwt.claim.sub', '', false);

-- Gid's anonymous learning (0002): no person columns, server-only, small groups hidden -------------------------------
select pg_temp.check((select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'gid_patterns' and column_name ~ '(user|email|name|profile|weight|note|birth)') = 0, 'gid_patterns has no way to tell who a row came from');
insert into public.gid_patterns (kind, level, plan_kind, weeks, days_per_week) select 'plan_kept', 0, 'strength', 6, 3 from generate_series(1, 5);
insert into public.gid_patterns (kind, level, plan_kind, weeks, days_per_week) values ('plan_kept', 2, 'hiit', 4, 5);
select pg_temp.check((select count(*) from public.gid_insights) = 1, 'groups under 5 are left out of what Gid sees');
set role authenticated;
select pg_temp.check(pg_temp.fails($$select * from public.gid_patterns$$), 'signed-in people cannot read the patterns');
select pg_temp.check(pg_temp.fails($$select * from public.gid_insights$$), 'signed-in people cannot read the totals');
reset role;
delete from public.gid_patterns;
-- People like you (0004): bands only, groups of 5 or more, server-only
insert into public.gid_patterns (kind, level, h_band, w_band, item) select 'workout_kept', 0, 3, 2, 'quick-upper' from generate_series(1, 5);
insert into public.gid_patterns (kind, level, h_band, w_band, item) values ('workout_kept', 0, 3, 2, 'booty-builder');
select pg_temp.check((select count(*) from public.gid_similar) = 1, 'people-like-you groups under 5 are left out');
select pg_temp.check(pg_temp.fails($$insert into public.gid_patterns (kind, level, h_band) values ('workout_kept', 0, 9)$$), 'bands only, never a real height');
set role authenticated;
select pg_temp.check(pg_temp.fails($$select * from public.gid_similar$$), 'signed-in people cannot read people-like-you totals');
reset role;
delete from public.gid_patterns;

-- Made by members (0003): opt-in, waits for approval, a report hides it, only admins review ---------------------------
insert into neon_auth."user" (id, email, name) values
  ('00000000-0000-0000-0000-0000000000e1', 'eve@example.com', 'Eve'), ('00000000-0000-0000-0000-0000000000e2', 'fay@example.com', 'Fay'),
  ('00000000-0000-0000-0000-0000000000e3', 'gus@example.com', 'Gus');
insert into public.profiles (id, email, first_name, status, role) values
  ('00000000-0000-0000-0000-0000000000e1', 'eve@example.com', 'Eve', 'active', 'member'),
  ('00000000-0000-0000-0000-0000000000e2', 'fay@example.com', 'Fay', 'active', 'member'),
  ('00000000-0000-0000-0000-0000000000e3', 'gus@example.com', 'Gus', 'active', 'admin');
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000e1', false);
set role authenticated;
insert into public.member_items (id, author_id, from_name, title, kind, item)
  values ('00000000-0000-0000-0000-0000000000a1', public.uid(), 'Eve', 'Leg day', 'w', '{"v":1,"t":"w"}');
select pg_temp.check((select status from public.member_items) = 'pending', 'a shared item starts waiting for approval');
select pg_temp.check(pg_temp.fails($$insert into public.member_items (author_id, from_name, title, kind, item, status) values (public.uid(), 'Eve', 'x', 'w', '{}', 'approved')$$), 'nobody can skip approval');
select pg_temp.check(pg_temp.fails($$insert into public.member_items (author_id, from_name, title, kind, item) values ('00000000-0000-0000-0000-0000000000e2', 'Fay', 'x', 'w', '{}')$$), 'nobody can share as someone else');
update public.member_items set status = 'approved';
select pg_temp.check((select status from public.member_items) = 'pending', 'makers cannot approve their own');
reset role;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000e2', false);
set role authenticated;
select pg_temp.check((select count(*) from public.member_items) = 0, 'others cannot see an item before it is approved');
reset role;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000e3', false);
set role authenticated;
update public.member_items set status = 'approved', reviewed_at = now();
reset role;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000e2', false);
set role authenticated;
select pg_temp.check((select count(*) from public.member_items) = 1, 'members see it once an admin approves it');
select public.count_member_save('00000000-0000-0000-0000-0000000000a1');
select pg_temp.check((select saves from public.member_items) = 1, 'saving it counts once');
select pg_temp.check(pg_temp.fails($$select email from public.profiles$$), 'the shelf never exposes emails');
insert into public.member_reports (item_id, user_id, reason) values ('00000000-0000-0000-0000-0000000000a1', public.uid(), 'spam');
select pg_temp.check((select count(*) from public.member_items) = 0, 'a report hides it at once');
select pg_temp.check((select count(*) from public.member_reports) = 0, 'members cannot read reports');
reset role;
set role anonymous;
select pg_temp.check(pg_temp.fails($$select * from public.member_items$$), 'signed-out requests cannot read the shelf');
reset role;
delete from public.profiles where id = '00000000-0000-0000-0000-0000000000e1';
select pg_temp.check((select count(*) from public.member_items) = 0, 'deleting an account takes their shared items down');
select set_config('request.jwt.claim.sub', '', false);

\echo 'All giddit database checks passed.'
