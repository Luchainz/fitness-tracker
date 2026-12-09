-- GIDDIT: first database schema (Postgres / Supabase). Matches GYM_APP_HANDOFF.md section 5 (v7).
-- A starting point: adjust as you build. Weights are stored in lb; the app converts for kg users.
-- With Supabase, profiles.id is the auth user's id, and every table below gets row-level security
-- (people read and write their own rows; friends may read finished workouts when privacy allows).

create extension if not exists "pgcrypto";

-- People ---------------------------------------------------------------------------------------------
create table profiles (
  id uuid primary key,                                  -- = auth.users.id
  email text unique not null,
  first_name text not null,
  last_name text,
  birthday date,                                        -- optional, only for the Birthday badge
  sign_in text not null check (sign_in in ('google', 'apple', 'email')),
  role text not null default 'member' check (role in ('member', 'admin')),
  status text not null default 'active' check (status in ('active', 'off', 'invited')),
  send_as text,                                         -- "From" name: name, "Coach <name>" or custom
  level smallint not null default 0 check (level between 0 and 2),   -- 0 beginner, 1 intermediate, 2 advanced
  workouts_a_week text,                                 -- sign-up answer: '0-1' | '2-4' | '5+'
  goals text[] not null default '{}',
  enjoys text[] not null default '{}',
  units text not null default 'lb' check (units in ('lb', 'kg')),
  week_starts text not null default 'mon' check (week_starts in ('mon', 'sun')),
  default_rest_s int not null default 90,
  map_body text not null default 'male' check (map_body in ('male', 'female')),
  who_sees text not null default 'friends' check (who_sees in ('me', 'friends', 'friends_coach')),
  notify jsonb not null default '{"remind":true,"sent":true,"friends":true,"cheers":true,"tips":false}',
  theme jsonb,                                          -- {hue, strength, brightness}; null = GIDDIT green
  agreed_terms_at timestamptz,
  last_active_at timestamptz,
  created_at timestamptz not null default now()
);

create table friend_requests (
  id uuid primary key default gen_random_uuid(),
  from_user uuid not null references profiles(id) on delete cascade,
  to_user uuid references profiles(id) on delete cascade,
  to_email text,                                        -- invite to someone without an account
  how text not null check (how in ('search', 'email', 'link')),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now()
);

create table friendships (                              -- one row per pair, user_a < user_b
  user_a uuid not null references profiles(id) on delete cascade,
  user_b uuid not null references profiles(id) on delete cascade,
  since timestamptz not null default now(),
  primary key (user_a, user_b),
  check (user_a < user_b)
);

-- Exercises ------------------------------------------------------------------------------------------
create table exercises (
  id text primary key,                                  -- starter list ids ("0662"); custom ones get a uuid string
  owner uuid references profiles(id) on delete cascade, -- null = shared library; set = someone's own exercise
  name text not null,
  body_part text not null,                              -- Chest, Back, Shoulders, Arms, Legs, Glutes, Core, Full body
  equipment text not null,                              -- Bodyweight, Dumbbells, Barbell, Kettlebell, Machine, Cable, Bands, Other
  target text,
  secondary text[] not null default '{}',
  steps text[] not null default '{}',
  tip text,
  notes text,                                           -- custom exercises
  media jsonb                                           -- picture / animation files, muscle highlights
);
create table favourite_exercises (
  user_id uuid references profiles(id) on delete cascade,
  exercise_id text references exercises(id) on delete cascade,
  primary key (user_id, exercise_id)
);
create table custom_equipment (
  user_id uuid references profiles(id) on delete cascade,
  name text not null,
  primary key (user_id, name)
);

-- Routines, workouts, blocks, sets -------------------------------------------------------------------
create table routines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  name text not null,
  body_part text,
  times_used int not null default 0,
  last_used date,
  created_at timestamptz not null default now()
);
create table routine_schedules (
  id uuid primary key default gen_random_uuid(),
  routine_id uuid not null references routines(id) on delete cascade,
  on_date date not null,
  repeat text not null default 'once' check (repeat in ('once', 'weekly'))
);

create table assignments (                              -- "Send a workout"
  id uuid primary key default gen_random_uuid(),
  sender uuid not null references profiles(id) on delete cascade,
  receiver uuid references profiles(id) on delete cascade,
  receiver_email text,
  from_name text not null,
  suggested_day date,
  mixing_allowed boolean not null default true,
  meals jsonb not null default '[]',
  note text,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'in_progress', 'completed')),
  created_at timestamptz not null default now()
);
create table assignment_options (                       -- 1-4 workouts to choose from; blocks hang off option_id
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references assignments(id) on delete cascade,
  position smallint not null,
  name text not null
);

create table workouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  on_date date not null,
  status text not null default 'coming_up' check (status in ('coming_up', 'in_progress', 'paused', 'completed', 'incomplete', 'deleted')),
  kind_of_day text,                                     -- Leg day, Push day, HIIT, ... or custom
  started_at timestamptz,
  paused_at timestamptz,
  duration_s int,
  notes text,
  routine_id uuid references routines(id) on delete set null,
  assignment_id uuid references assignments(id) on delete set null,
  program_run_id uuid,                                  -- set when the workout is a program day
  picked_mix jsonb,                                     -- for "pick or mix": which blocks came from which option
  time_of_day text check (time_of_day in ('morning', 'midday', 'evening', 'any'))
);

create table blocks (                                   -- belongs to exactly one of: workout, routine, assignment option
  id uuid primary key default gen_random_uuid(),
  workout_id uuid references workouts(id) on delete cascade,
  routine_id uuid references routines(id) on delete cascade,
  option_id uuid references assignment_options(id) on delete cascade,
  position smallint not null,
  name text not null,
  hiit jsonb,                                           -- {rounds, work_s, rest_s} for HIIT blocks
  copied_from uuid references blocks(id) on delete set null,
  check (num_nonnulls(workout_id, routine_id, option_id) = 1)
);
create table block_people (                             -- friends who joined a block
  block_id uuid references blocks(id) on delete cascade,
  user_id uuid references profiles(id) on delete cascade,
  primary key (block_id, user_id)
);

create table sets (
  id uuid primary key default gen_random_uuid(),
  block_id uuid not null references blocks(id) on delete cascade,
  exercise_id text not null references exercises(id),
  user_id uuid not null references profiles(id) on delete cascade,   -- a friend's sets are saved under the friend
  set_no smallint not null,
  weight_lb numeric(6,1),                               -- null = bodyweight
  band text,                                            -- "heavy band" etc.
  reps smallint,
  target_reps smallint,
  rest_s int,
  equipment text,
  superset char(1),                                     -- A-G
  done boolean not null default false,
  done_at timestamptz
);
create index sets_user_exercise on sets (user_id, exercise_id, done_at);

-- Plans, programs, saved, badges ---------------------------------------------------------------------
create table plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  type text not null check (type in ('strength', 'weight', 'fitness', 'custom')),
  exercise_id text references exercises(id),
  start_value numeric, goal_value numeric, current_value numeric, unit text, step numeric,
  start_date date, end_date date, notes text
);
create table weigh_ins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  on_date date not null,
  weight_lb numeric(5,1) not null,
  diet_note text, feeling_note text
);

create table programs (                                 -- the library (can also be generated in code)
  id uuid primary key default gen_random_uuid(),
  name text not null,
  kind text not null,                                   -- ppl, ul, full, hiit, pilates, yoga, box
  days_a_week smallint not null check (days_a_week in (3, 5, 7)),
  start_level smallint not null check (start_level between 0 and 2),
  weeks smallint not null check (weeks between 2 and 4),
  made_for text not null default 'any' check (made_for in ('any', 'ecto', 'meso', 'endo')),
  days jsonb not null                                   -- per week and day: level + moves (see 3.19 ladders)
);
create table program_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  program_id uuid not null references programs(id),
  start_date date not null,
  status text not null default 'active' check (status in ('active', 'ended', 'finished'))
);

create table program_edits (                            -- "Your version" of a program
  id uuid primary key default gen_random_uuid(),
  program_run_id uuid references program_runs(id) on delete cascade,
  saved_copy_of uuid references programs(id) on delete cascade,  -- or a saved-for-later copy before starting
  user_id uuid not null references profiles(id) on delete cascade,
  day_name text not null,                               -- 'Push day', 'HIIT A', ...
  week smallint,                                        -- null = every week
  moves jsonb not null                                  -- [{slot, lv|null}] or [{own: 'Sled push'}]
);

create table saved_for_later (
  user_id uuid references profiles(id) on delete cascade,
  item_type text not null check (item_type in ('workout', 'routine', 'program', 'assignment')),
  item_id uuid not null,
  saved_at timestamptz not null default now(),
  primary key (user_id, item_type, item_id)
);

create table badges_earned (
  user_id uuid references profiles(id) on delete cascade,
  badge text not null,                                  -- first_workout, streak_7, workouts_25, early_bird, birthday, ...
  earned_on date not null,
  primary key (user_id, badge)
);
create table own_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  text text not null,
  done_on date
);
create table cheers (
  user_id uuid references profiles(id) on delete cascade,
  target_type text not null check (target_type in ('workout', 'badge', 'program', 'record')),
  target_id text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, target_type, target_id)
);

-- Journal and Learn ----------------------------------------------------------------------------------
create table journal_entries (                          -- private, always
  user_id uuid references profiles(id) on delete cascade,
  on_date date not null,
  sleep_h numeric(3,1),
  weight_lb numeric(5,1),
  wake_feeling smallint check (wake_feeling between 1 and 5),
  meals jsonb not null default '[]',                    -- [{category, time, text}] category: breakfast|lunch|dinner|snack|beverage
  notes text,
  workout_id uuid references workouts(id) on delete set null,
  workout_feeling smallint check (workout_feeling between 1 and 5),
  workout_note text,
  primary key (user_id, on_date)
);

create table lessons (
  id text primary key,
  topic text not null, emoji text, title text not null, summary text, why text,
  do_this text[] not null default '{}', muscles text[] not null default '{}', exercise_ids text[] not null default '{}',
  tags text[] not null default '{}', links jsonb not null default '[]', note text,
  minutes smallint, path_order smallint, published boolean not null default false
);
create table lesson_progress (
  user_id uuid references profiles(id) on delete cascade,
  lesson_id text references lessons(id) on delete cascade,
  read boolean not null default false, saved boolean not null default false,
  primary key (user_id, lesson_id)
);
create table lesson_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete set null,
  text text not null, created_at timestamptz not null default now()
);
create table goal_check_requests (                      -- "Ask Lamar for a 1-on-1 goal check"
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  status text not null default 'new' check (status in ('new', 'booked', 'done'))
);

-- Calculated, never typed in twice: calendar, streaks, records, Progress charts and Monthly report all come
-- from workouts + sets + weigh_ins + journal_entries.
