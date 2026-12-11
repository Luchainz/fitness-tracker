-- Checks for supabase/giddit/*.sql. Run through tests/db/run.sh on a throwaway database, never a real one.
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

-- People: Alice and Bob use GIDDIT, Dee only uses the DJ app, Carol joins GIDDIT later after being sent things.
insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'alice@example.com', '{"first_name":"Alice","last_name":"A"}', '{"provider":"email"}'),
  ('00000000-0000-0000-0000-00000000000b', 'bob@example.com', '{"full_name":"Bob Builder"}', '{"provider":"google"}'),
  ('00000000-0000-0000-0000-00000000000c', 'Carol@Example.com', '{}', '{}'),
  ('00000000-0000-0000-0000-00000000000d', 'dee@example.com', '{}', '{}');

select pg_temp.check((select count(*) from giddit.profiles) = 0, 'new logins (DJ or GIDDIT) get no GIDDIT profile by themselves');
select pg_temp.check((select count(*) from public.profiles) = 4, 'the DJ app''s own sign-up trigger still works');

-- Signed out ------------------------------------------------------------------------------------------------------
set role anon;
select pg_temp.check(pg_temp.fails('select giddit.ensure_profile()'), 'anon cannot run ensure_profile');
select pg_temp.check(pg_temp.fails('select giddit.are_friends(gen_random_uuid(), gen_random_uuid())'), 'anon cannot run are_friends');
select pg_temp.check(pg_temp.fails('select * from giddit.profiles'), 'anon cannot read profiles');
reset role;

-- The admin-only email lookup is for the server (service role) alone.
set role authenticated;
select pg_temp.check(pg_temp.fails($$select giddit.login_id_for_email('dee@example.com')$$), 'signed-in people cannot look up logins by email');
reset role;
set role service_role;
select pg_temp.check(giddit.login_id_for_email(' DEE@example.com') = '00000000-0000-0000-0000-00000000000d', 'the server can look up a login by email');
select pg_temp.check(giddit.login_id_for_email('nobody@example.com') is null, 'unknown email gives no login');
reset role;

-- Alice opens GIDDIT ----------------------------------------------------------------------------------------------
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
set role authenticated;
select pg_temp.check(pg_temp.fails($$insert into giddit.user_data (user_id, data) values (auth.uid(), '{}')$$),
  'before ensure_profile, nothing can be saved');
select pg_temp.check((select first_name from giddit.ensure_profile()) = 'Alice', 'ensure_profile makes the profile');
select pg_temp.check((select status from giddit.ensure_profile()) = 'active', 'ensure_profile is safe to call again');
reset role;
select pg_temp.check((select count(*) from giddit.profiles where id = '00000000-0000-0000-0000-00000000000a') = 1,
  'signing in twice makes exactly one profile');
set role authenticated;
insert into giddit.user_data (user_id, data) values (auth.uid(), '{"workouts":{}}')
  on conflict (user_id) do update set data = excluded.data, updated_at = now();
select pg_temp.check((select count(*) from giddit.user_data) = 1, 'Alice saves and reads her own data');
select pg_temp.check(pg_temp.fails($$select email from giddit.profiles$$), 'emails are not readable');
select pg_temp.check(pg_temp.fails($$update giddit.profiles set role = 'admin' where id = auth.uid()$$), 'nobody can make themselves admin');
-- Alice invites Carol by email and sends her a workout before Carol has joined.
insert into giddit.friend_requests (from_id, to_email) values (auth.uid(), 'carol@example.com');
insert into giddit.assignments (id, sender_id, from_name, day, options)
  values ('00000000-0000-0000-0000-0000000000f1', auth.uid(), 'Alice', current_date, '[{"name":"Legs"}]');
insert into giddit.assignment_recipients (assignment_id, receiver_email) values ('00000000-0000-0000-0000-0000000000f1', 'carol@example.com');
reset role;

-- Bob opens GIDDIT, cannot see Alice's data ------------------------------------------------------------------------
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
set role authenticated;
select pg_temp.check((select first_name || '/' || provider from giddit.ensure_profile()) = 'Bob/google', 'name and provider come from the login');
select pg_temp.check((select count(*) from giddit.user_data) = 0, 'Bob cannot read Alice''s data');
select pg_temp.check(pg_temp.fails($$insert into giddit.user_data (user_id, data) values ('00000000-0000-0000-0000-00000000000a', '{}')$$),
  'Bob cannot write Alice''s data');
select pg_temp.check((select count(*) from giddit.find_profile_by_email('ALICE@example.com')) = 1, 'find by exact email finds GIDDIT people');
select pg_temp.check((select count(*) from giddit.find_profile_by_email('dee@example.com')) = 0, 'DJ-only logins are never found');
insert into giddit.friend_requests (id, from_id, to_id) values ('00000000-0000-0000-0000-0000000000e1', auth.uid(), '00000000-0000-0000-0000-00000000000a');
reset role;

-- Alice accepts, friends see each other's activity ---------------------------------------------------------------
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
set role authenticated;
select giddit.accept_friend_request('00000000-0000-0000-0000-0000000000e1');
insert into giddit.activity (user_id, kind, title, day, ref) values (auth.uid(), 'workout', 'Legs', current_date, 'w:1'),
  (auth.uid(), 'plan', 'Push', current_date, 'plan:2');
reset role;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
set role authenticated;
select pg_temp.check(giddit.are_friends(auth.uid(), '00000000-0000-0000-0000-00000000000a'), 'accepting makes them friends');
select pg_temp.check((select count(*) from giddit.activity) = 2, 'friends see finished workouts and plans');
insert into giddit.cheers (activity_id, user_id) select id, auth.uid() from giddit.activity where ref = 'w:1';
reset role;

-- Carol joins: what was sent to her email is hers now --------------------------------------------------------------
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000c', false);
set role authenticated;
select giddit.ensure_profile();
select pg_temp.check((select count(*) from giddit.friend_requests where to_id = auth.uid()) = 1, 'friend requests sent to her email are linked');
select pg_temp.check((select count(*) from giddit.assignment_recipients where receiver_id = auth.uid()) = 1, 'workouts sent to her email are linked');
select pg_temp.check((select count(*) from giddit.assignments) = 1, 'she can open the workout that was sent');
reset role;

-- Admin turns Bob off (GIDDIT only; his login is untouched) --------------------------------------------------------
update giddit.profiles set status = 'off' where id = '00000000-0000-0000-0000-00000000000b';
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
set role authenticated;
select pg_temp.check(pg_temp.fails($$insert into giddit.user_data (user_id, data) values (auth.uid(), '{}')$$), 'turned off: cannot save');
select pg_temp.check(pg_temp.fails($$insert into giddit.friend_requests (from_id, to_email) values (auth.uid(), 'x@example.com')$$), 'turned off: cannot add friends');
select pg_temp.check(pg_temp.fails($$select giddit.remove_friend('00000000-0000-0000-0000-00000000000a')$$), 'turned off: cannot remove friends');
select pg_temp.check((select status from giddit.ensure_profile()) = 'off', 'signing in again does not turn him back on');
reset role;
update giddit.profiles set status = 'active' where id = '00000000-0000-0000-0000-00000000000b';

-- An invited profile becomes active on first sign-in ----------------------------------------------------------------
insert into giddit.profiles (id, email, status) values ('00000000-0000-0000-0000-00000000000d', 'dee@example.com', 'invited');
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000d', false);
set role authenticated;
select pg_temp.check((select status from giddit.ensure_profile()) = 'active', 'invited becomes active on first sign-in');
reset role;
delete from giddit.profiles where id = '00000000-0000-0000-0000-00000000000d';

-- Alice deletes her GIDDIT account: all her GIDDIT data goes, her login and DJ data stay -----------------------------
delete from giddit.profiles where id = '00000000-0000-0000-0000-00000000000a';
select pg_temp.check((select count(*) from giddit.user_data where user_id = '00000000-0000-0000-0000-00000000000a') = 0, 'her synced data is gone');
select pg_temp.check((select count(*) from giddit.activity) = 0, 'her activity and its cheers are gone');
select pg_temp.check((select count(*) from giddit.friendships) = 0, 'her friendships are gone');
select pg_temp.check((select sender_id is null from giddit.assignments), 'workouts she sent stay with the people she sent them to');
select pg_temp.check((select count(*) from auth.users) = 4, 'every login is still there');
select pg_temp.check((select count(*) from public.profiles) = 4, 'every DJ app profile is still there');
select set_config('request.jwt.claim.sub', '', false);

\echo 'All giddit database checks passed.'
