-- ============================================================================
-- Level Up — Supabase schema (isolated in `levelup`, not `public`)
--
-- After running this SQL:
--   Dashboard → Project Settings → API → Exposed schemas → add `levelup`
-- ============================================================================

create extension if not exists "uuid-ossp";

create schema if not exists levelup;

grant usage on schema levelup to postgres, anon, authenticated, service_role;
grant all on all tables in schema levelup to postgres, anon, authenticated, service_role;
grant all on all sequences in schema levelup to postgres, anon, authenticated, service_role;
grant all on all routines in schema levelup to postgres, anon, authenticated, service_role;
alter default privileges in schema levelup
  grant all on tables to postgres, anon, authenticated, service_role;
alter default privileges in schema levelup
  grant all on sequences to postgres, anon, authenticated, service_role;
alter default privileges in schema levelup
  grant all on routines to postgres, anon, authenticated, service_role;

-- ============================================================================
-- PROFILES  (screen 02 Profile Setup, 03 Home, 09 Avatar)
-- ============================================================================
create table if not exists levelup.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  email         text,
  display_name  text,
  date_of_birth date,
  height_cm     numeric(5,1),
  weight_kg     numeric(5,1),
  avatar_config jsonb        not null default '{}'::jsonb,
  xp            integer      not null default 0,
  level         integer      not null default 1,
  total_points  integer      not null default 0,
  streak_days   integer      not null default 0,
  last_active   date,
  onboarded     boolean      not null default false,
  created_at    timestamptz  not null default now(),
  updated_at    timestamptz  not null default now()
);

-- ============================================================================
-- EXERCISE LIBRARY  (screen 04 Workouts, 08 Skill Tree)
-- ============================================================================
create table if not exists levelup.exercises (
  id              uuid primary key default uuid_generate_v4(),
  name            text not null,
  category        text,
  muscle_group    text,
  is_calisthenics boolean not null default false,
  created_at      timestamptz not null default now()
);

-- ============================================================================
-- ROUTINES + template exercises  (screen 04 Workouts)
-- ============================================================================
create table if not exists levelup.routines (
  id          uuid primary key default uuid_generate_v4(),
  user_id     uuid not null references levelup.profiles (id) on delete cascade,
  name        text not null,
  description text,
  created_at  timestamptz not null default now()
);

create table if not exists levelup.routine_exercises (
  id           uuid primary key default uuid_generate_v4(),
  routine_id   uuid not null references levelup.routines (id) on delete cascade,
  exercise_id  uuid not null references levelup.exercises (id),
  position     integer not null default 0,
  target_sets  integer,
  target_reps  integer
);

-- ============================================================================
-- WORKOUT SESSIONS + logged sets  (screen 06 Active, 07 Complete)
-- ============================================================================
create table if not exists levelup.workout_sessions (
  id            uuid primary key default uuid_generate_v4(),
  user_id       uuid not null references levelup.profiles (id) on delete cascade,
  routine_id    uuid references levelup.routines (id) on delete set null,
  started_at    timestamptz not null default now(),
  completed_at  timestamptz,
  xp_earned     integer not null default 0,
  points_earned integer not null default 0,
  notes         text
);

create table if not exists levelup.session_sets (
  id          uuid primary key default uuid_generate_v4(),
  session_id  uuid not null references levelup.workout_sessions (id) on delete cascade,
  exercise_id uuid not null references levelup.exercises (id),
  set_number  integer not null,
  reps        integer,
  weight_kg   numeric(6,2),
  rpe         numeric(3,1),
  completed   boolean not null default false
);

-- ============================================================================
-- TRACKABLE PARAMETERS  (screen 05 Check-in, 10 Parameters)
-- ============================================================================
create table if not exists levelup.parameters (
  id         uuid primary key default uuid_generate_v4(),
  name       text not null,
  unit       text,
  input_type text not null default 'number',
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists levelup.user_parameters (
  user_id      uuid not null references levelup.profiles (id) on delete cascade,
  parameter_id uuid not null references levelup.parameters (id) on delete cascade,
  position     integer not null default 0,
  primary key (user_id, parameter_id)
);

create table if not exists levelup.checkin_entries (
  id           uuid primary key default uuid_generate_v4(),
  user_id      uuid not null references levelup.profiles (id) on delete cascade,
  session_id   uuid references levelup.workout_sessions (id) on delete cascade,
  parameter_id uuid not null references levelup.parameters (id),
  value        numeric(8,2),
  recorded_at  timestamptz not null default now()
);

-- ============================================================================
-- SKILL TREE  (screen 08 Skill Tree)
-- ============================================================================
create table if not exists levelup.skills (
  id              uuid primary key default uuid_generate_v4(),
  name            text not null,
  description     text,
  tier            integer not null default 1,
  parent_skill_id uuid references levelup.skills (id),
  xp_required     integer not null default 0
);

create table if not exists levelup.user_skills (
  user_id     uuid not null references levelup.profiles (id) on delete cascade,
  skill_id    uuid not null references levelup.skills (id) on delete cascade,
  unlocked_at timestamptz not null default now(),
  primary key (user_id, skill_id)
);

-- ============================================================================
-- ACHIEVEMENTS / TROPHIES  (screen 07 Complete, 13 Trophies)
-- ============================================================================
create table if not exists levelup.achievements (
  id          uuid primary key default uuid_generate_v4(),
  name        text not null,
  description text,
  points      integer not null default 0,
  goal        integer not null default 1
);

create table if not exists levelup.user_achievements (
  user_id        uuid not null references levelup.profiles (id) on delete cascade,
  achievement_id uuid not null references levelup.achievements (id) on delete cascade,
  progress       integer not null default 0,
  earned_at      timestamptz,
  primary key (user_id, achievement_id)
);

-- ============================================================================
-- PERSONAL RECORDS  (screen 04 Workouts PRs, 11 Data)
-- ============================================================================
create table if not exists levelup.personal_records (
  id          uuid primary key default uuid_generate_v4(),
  user_id     uuid not null references levelup.profiles (id) on delete cascade,
  exercise_id uuid not null references levelup.exercises (id),
  value       numeric(8,2) not null,
  unit        text not null default 'kg',
  achieved_at timestamptz not null default now()
);

-- ============================================================================
-- INDEXES
-- ============================================================================
create index if not exists idx_sessions_user on levelup.workout_sessions (user_id, started_at desc);
create index if not exists idx_sets_session on levelup.session_sets (session_id);
create index if not exists idx_checkins_user on levelup.checkin_entries (user_id, recorded_at desc);
create index if not exists idx_prs_user_exercise on levelup.personal_records (user_id, exercise_id);
create index if not exists idx_routines_user on levelup.routines (user_id);

-- ============================================================================
-- LEADERBOARD VIEW  (screen 12 Leaderboard)
-- ============================================================================
create or replace view levelup.leaderboard
with (security_invoker = true) as
  select
    id,
    display_name,
    level,
    total_points,
    rank() over (order by total_points desc) as rank
  from levelup.profiles
  where onboarded = true;

grant select on levelup.leaderboard to anon, authenticated, service_role;

-- ============================================================================
-- FUNCTIONS & TRIGGERS
-- ============================================================================
create or replace function levelup.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end; $$;

drop trigger if exists trg_profiles_updated on levelup.profiles;
create trigger trg_profiles_updated
  before update on levelup.profiles
  for each row execute function levelup.set_updated_at();

create or replace function levelup.handle_new_user()
returns trigger language plpgsql security definer set search_path = levelup, public as $$
begin
  insert into levelup.profiles (id, email, display_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', ''))
  on conflict (id) do nothing;
  return new;
end; $$;

drop trigger if exists on_auth_user_created_levelup on auth.users;
create trigger on_auth_user_created_levelup
  after insert on auth.users
  for each row execute function levelup.handle_new_user();

-- ============================================================================
-- ROW LEVEL SECURITY
-- ============================================================================
alter table levelup.profiles           enable row level security;
alter table levelup.exercises          enable row level security;
alter table levelup.routines           enable row level security;
alter table levelup.routine_exercises  enable row level security;
alter table levelup.workout_sessions   enable row level security;
alter table levelup.session_sets       enable row level security;
alter table levelup.parameters         enable row level security;
alter table levelup.user_parameters    enable row level security;
alter table levelup.checkin_entries    enable row level security;
alter table levelup.skills             enable row level security;
alter table levelup.user_skills        enable row level security;
alter table levelup.achievements       enable row level security;
alter table levelup.user_achievements  enable row level security;
alter table levelup.personal_records   enable row level security;

create policy "profiles readable by authenticated"
  on levelup.profiles for select to authenticated using (true);
create policy "update own profile"
  on levelup.profiles for update to authenticated using (auth.uid() = id);
create policy "insert own profile"
  on levelup.profiles for insert to authenticated with check (auth.uid() = id);

create policy "read exercises"    on levelup.exercises    for select to authenticated using (true);
create policy "insert exercises"  on levelup.exercises    for insert to authenticated with check (true);
create policy "delete exercises"  on levelup.exercises    for delete to authenticated using (true);
create policy "read parameters"   on levelup.parameters   for select to authenticated using (true);
create policy "insert parameters" on levelup.parameters   for insert to authenticated with check (true);
create policy "delete parameters" on levelup.parameters   for delete to authenticated using (true);
create policy "read skills"       on levelup.skills       for select to authenticated using (true);
create policy "read achievements" on levelup.achievements for select to authenticated using (true);

create policy "own routines" on levelup.routines
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own routine_exercises" on levelup.routine_exercises
  for all to authenticated
  using (exists (select 1 from levelup.routines r where r.id = routine_id and r.user_id = auth.uid()))
  with check (exists (select 1 from levelup.routines r where r.id = routine_id and r.user_id = auth.uid()));
create policy "own sessions" on levelup.workout_sessions
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own session_sets" on levelup.session_sets
  for all to authenticated
  using (exists (select 1 from levelup.workout_sessions s where s.id = session_id and s.user_id = auth.uid()))
  with check (exists (select 1 from levelup.workout_sessions s where s.id = session_id and s.user_id = auth.uid()));
create policy "own user_parameters" on levelup.user_parameters
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own checkins" on levelup.checkin_entries
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own user_skills" on levelup.user_skills
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own user_achievements" on levelup.user_achievements
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own personal_records" on levelup.personal_records
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
