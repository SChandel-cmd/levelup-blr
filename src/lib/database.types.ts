/**
 * Hand-authored types that mirror supabase/schema.sql.
 * For a generated version once your project is live:
 *   npx supabase gen types typescript --project-id <ref> > src/lib/database.types.ts
 */
export type Profile = {
  id: string;
  email: string | null;
  display_name: string | null;
  date_of_birth: string | null;
  height_cm: number | null;
  weight_kg: number | null;
  avatar_config: Record<string, unknown>;
  xp: number;
  level: number;
  total_points: number;
  streak_days: number;
  last_active: string | null;
  onboarded: boolean;
  created_at: string;
  updated_at: string;
};

export type Exercise = {
  id: string;
  name: string;
  category: string | null;
  muscle_group: string | null;
  is_calisthenics: boolean;
  created_at: string;
};

export type Routine = {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  created_at: string;
};

export type RoutineExercise = {
  id: string;
  routine_id: string;
  exercise_id: string;
  position: number;
  target_sets: number | null;
  target_reps: number | null;
  exercise?: Exercise;
};

export type WorkoutSession = {
  id: string;
  user_id: string;
  routine_id: string | null;
  started_at: string;
  completed_at: string | null;
  xp_earned: number;
  points_earned: number;
  notes: string | null;
};

export type SessionSet = {
  id: string;
  session_id: string;
  exercise_id: string;
  set_number: number;
  reps: number | null;
  weight_kg: number | null;
  rpe: number | null;
  completed: boolean;
};

export type Parameter = {
  id: string;
  name: string;
  unit: string | null;
  input_type: 'number' | 'scale' | 'boolean';
  is_default: boolean;
  created_at: string;
};

export type UserParameter = {
  user_id: string;
  parameter_id: string;
  position: number;
  parameter?: Parameter;
};

export type CheckinEntry = {
  id: string;
  user_id: string;
  session_id: string | null;
  parameter_id: string;
  value: number | null;
  recorded_at: string;
};

export type Skill = {
  id: string;
  name: string;
  description: string | null;
  tier: number;
  parent_skill_id: string | null;
  xp_required: number;
};

export type UserSkill = {
  user_id: string;
  skill_id: string;
  unlocked_at: string;
};

export type Achievement = {
  id: string;
  name: string;
  description: string | null;
  points: number;
  goal: number;
};

export type UserAchievement = {
  user_id: string;
  achievement_id: string;
  progress: number;
  earned_at: string | null;
  achievement?: Achievement;
};

export type PersonalRecord = {
  id: string;
  user_id: string;
  exercise_id: string;
  value: number;
  unit: string;
  achieved_at: string;
  exercise?: Exercise;
};

export type LeaderboardRow = {
  id: string;
  display_name: string | null;
  level: number;
  total_points: number;
  rank: number;
};

// Relationships required by @supabase/supabase-js ≥2.49 table generics.
type Table<
  Row,
  Insert = Partial<Row>,
  Update = Partial<Row>,
> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

export type Database = {
  public: {
    Tables: {
      profiles: Table<Profile, Partial<Profile> & { id: string }>;
      exercises: Table<Exercise>;
      routines: Table<Routine, Partial<Routine> & { user_id: string; name: string }>;
      routine_exercises: Table<
        RoutineExercise,
        Partial<RoutineExercise> & { routine_id: string; exercise_id: string }
      >;
      workout_sessions: Table<WorkoutSession, Partial<WorkoutSession> & { user_id: string }>;
      session_sets: Table<
        SessionSet,
        Partial<SessionSet> & { session_id: string; exercise_id: string; set_number: number }
      >;
      parameters: Table<Parameter>;
      user_parameters: Table<UserParameter, UserParameter>;
      checkin_entries: Table<
        CheckinEntry,
        Partial<CheckinEntry> & { user_id: string; parameter_id: string }
      >;
      skills: Table<Skill>;
      user_skills: Table<UserSkill, UserSkill>;
      achievements: Table<Achievement>;
      user_achievements: Table<
        UserAchievement,
        Partial<UserAchievement> & { user_id: string; achievement_id: string }
      >;
      personal_records: Table<
        PersonalRecord,
        Partial<PersonalRecord> & { user_id: string; exercise_id: string; value: number }
      >;
    };
    Views: {
      leaderboard: { Row: LeaderboardRow; Relationships: [] };
    };
    Functions: { [_ in never]: never };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
