-- ============================================================================
-- Level Up — seed data for the shared library tables.
-- Run AFTER schema.sql. Safe to re-run (idempotent-ish via not-exists guards).
-- ============================================================================

insert into public.exercises (name, category, muscle_group, is_calisthenics)
select * from (values
  ('Push-up',        'push', 'chest',      true),
  ('Pull-up',        'pull', 'back',       true),
  ('Dip',            'push', 'triceps',    true),
  ('Squat',          'legs', 'quads',      true),
  ('Pistol Squat',   'legs', 'quads',      true),
  ('Plank',          'core', 'abs',        true),
  ('Bench Press',    'push', 'chest',      false),
  ('Deadlift',       'pull', 'back',       false),
  ('Barbell Squat',  'legs', 'quads',      false),
  ('Overhead Press', 'push', 'shoulders',  false)
) as v(name, category, muscle_group, is_calisthenics)
where not exists (select 1 from public.exercises e where e.name = v.name);

insert into public.parameters (name, unit, input_type, is_default)
select * from (values
  ('Sleep',       'hrs', 'number',  true),
  ('Soreness',    '/10', 'scale',   true),
  ('Mood',        '/10', 'scale',   true),
  ('Energy',      '/10', 'scale',   true),
  ('Bodyweight',  'kg',  'number',  false),
  ('Resting HR',  'bpm', 'number',  false),
  ('Hydration',   'L',   'number',  false)
) as v(name, unit, input_type, is_default)
where not exists (select 1 from public.parameters p where p.name = v.name);

insert into public.skills (name, description, tier, xp_required)
select * from (values
  ('Wall Push-up',      'The starting point.',                 1, 0),
  ('Incline Push-up',   'Hands elevated.',                     2, 200),
  ('Full Push-up',      'Standard form, full range.',          3, 600),
  ('Diamond Push-up',   'Hands together, triceps focus.',      4, 1200),
  ('Archer Push-up',    'Unilateral loading.',                 5, 2000),
  ('One-arm Push-up',   'The boss fight.',                     6, 3500)
) as v(name, description, tier, xp_required)
where not exists (select 1 from public.skills s where s.name = v.name);

insert into public.achievements (name, description, points, goal)
select * from (values
  ('First Blood',    'Complete your first workout.',        50,  1),
  ('Consistency I',  'Hit a 7-day streak.',                100,  7),
  ('Century',        'Log 100 total sets.',                250, 100),
  ('Iron Will',      'Complete 25 workouts.',              300, 25),
  ('Rank Climber',   'Reach the top 10 on the leaderboard.',400, 1)
) as v(name, description, points, goal)
where not exists (select 1 from public.achievements a where a.name = v.name);
