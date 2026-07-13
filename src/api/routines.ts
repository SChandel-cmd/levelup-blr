import { supabase } from '@/lib/supabase';
import type { Exercise, PersonalRecord, Routine, RoutineExercise } from '@/lib/database.types';

export type RoutineWithExercises = Routine & { exercises: RoutineExercise[] };

export type ExerciseConfig = { id: string; sets: number; reps: number };

export async function fetchRoutines(userId: string): Promise<RoutineWithExercises[]> {
  const { data: routines, error } = await supabase
    .from('routines')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;

  const { data: rex } = await supabase
    .from('routine_exercises')
    .select('*, exercise:exercises(*)')
    .in('routine_id', (routines ?? []).map((r) => r.id))
    .order('position');

  return (routines ?? []).map((r) => ({
    ...r,
    exercises: (rex ?? []).filter((re) => re.routine_id === r.id),
  }));
}

export async function fetchExercises(): Promise<Exercise[]> {
  const { data, error } = await supabase
    .from('exercises')
    .select('*')
    .order('name');
  if (error) throw error;
  return data ?? [];
}

export async function createRoutine(
  userId: string,
  name: string,
  exercises: ExerciseConfig[],
): Promise<Routine> {
  const { data: routine, error } = await supabase
    .from('routines')
    .insert({ user_id: userId, name })
    .select()
    .single();
  if (error) throw error;

  if (exercises.length > 0) {
    const rows = exercises.map((cfg, i) => ({
      routine_id: routine.id,
      exercise_id: cfg.id,
      position: i,
      target_sets: cfg.sets,
      target_reps: cfg.reps,
    }));
    await supabase.from('routine_exercises').insert(rows);
  }
  return routine;
}

export async function updateRoutine(
  routineId: string,
  name: string,
  exercises: ExerciseConfig[],
): Promise<void> {
  const { error: nameError } = await supabase
    .from('routines')
    .update({ name })
    .eq('id', routineId);
  if (nameError) throw nameError;

  const { error: delError } = await supabase
    .from('routine_exercises')
    .delete()
    .eq('routine_id', routineId);
  if (delError) throw delError;

  if (exercises.length > 0) {
    const rows = exercises.map((cfg, i) => ({
      routine_id: routineId,
      exercise_id: cfg.id,
      position: i,
      target_sets: cfg.sets,
      target_reps: cfg.reps,
    }));
    const { error: insError } = await supabase.from('routine_exercises').insert(rows);
    if (insError) throw insError;
  }
}

export async function createExercise(
  name: string,
  category: string,
  muscleGroup: string,
  isCalisthenics: boolean,
): Promise<Exercise> {
  const { data, error } = await supabase
    .from('exercises')
    .insert({ name: name.trim(), category, muscle_group: muscleGroup, is_calisthenics: isCalisthenics })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteExercise(id: string) {
  const { error } = await supabase.from('exercises').delete().eq('id', id);
  if (error) throw error;
}

export async function deleteRoutine(id: string) {
  const { error } = await supabase.from('routines').delete().eq('id', id);
  if (error) throw error;
}

export async function fetchPersonalRecords(userId: string): Promise<PersonalRecord[]> {
  const { data, error } = await supabase
    .from('personal_records')
    .select('*, exercise:exercises(*)')
    .eq('user_id', userId)
    .order('achieved_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}
