import { supabase } from '@/lib/supabase';
import type { WorkoutSession, SessionSet } from '@/lib/database.types';
import { levelFromXp } from './profiles';

const XP_PER_SET = 20;
const POINTS_PER_SET = 5;

export async function startSession(userId: string, routineId?: string): Promise<WorkoutSession> {
  const { data, error } = await supabase
    .from('workout_sessions')
    .insert({ user_id: userId, routine_id: routineId ?? null })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function logSet(set: Omit<SessionSet, 'id' | 'completed'>): Promise<SessionSet> {
  const { data, error } = await supabase
    .from('session_sets')
    .insert({ ...set, completed: true })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function finishSession(
  sessionId: string,
  userId: string,
  totalSets: number,
): Promise<{ xpEarned: number; pointsEarned: number; leveledUp: boolean; newLevel: number }> {
  const xpEarned = totalSets * XP_PER_SET;
  const pointsEarned = totalSets * POINTS_PER_SET;

  // Mark session complete
  await supabase
    .from('workout_sessions')
    .update({ completed_at: new Date().toISOString(), xp_earned: xpEarned, points_earned: pointsEarned })
    .eq('id', sessionId);

  // Fetch current profile
  const { data: profile } = await supabase
    .from('profiles')
    .select('xp, level, total_points, streak_days, last_active')
    .eq('id', userId)
    .single();

  const oldXp = profile?.xp ?? 0;
  const newXp = oldXp + xpEarned;
  const newPoints = (profile?.total_points ?? 0) + pointsEarned;

  const oldLevel = levelFromXp(oldXp).level;
  const { level: newLevel } = levelFromXp(newXp);

  // Update streak
  const today = new Date().toISOString().split('T')[0];
  const lastActive = profile?.last_active ?? '';
  const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
  const newStreak =
    lastActive === today
      ? profile?.streak_days ?? 1
      : lastActive === yesterday
        ? (profile?.streak_days ?? 0) + 1
        : 1;

  await supabase
    .from('profiles')
    .update({ xp: newXp, level: newLevel, total_points: newPoints, streak_days: newStreak, last_active: today })
    .eq('id', userId);

  // Update "First Blood" achievement progress
  await incrementAchievementProgress(userId, 'First Blood', 1);
  await setAchievementProgress(userId, 'Century', totalSets);

  return { xpEarned, pointsEarned, leveledUp: newLevel > oldLevel, newLevel };
}

async function incrementAchievementProgress(userId: string, achievementName: string, by: number) {
  const { data: ach } = await supabase
    .from('achievements')
    .select('id, goal')
    .eq('name', achievementName)
    .single();
  if (!ach) return;

  const { data: ua } = await supabase
    .from('user_achievements')
    .select('progress')
    .eq('user_id', userId)
    .eq('achievement_id', ach.id)
    .single();

  const current = ua?.progress ?? 0;
  const newProgress = current + by;
  const earned = newProgress >= ach.goal;

  await supabase.from('user_achievements').upsert({
    user_id: userId,
    achievement_id: ach.id,
    progress: newProgress,
    earned_at: earned ? new Date().toISOString() : null,
  });
}

async function setAchievementProgress(userId: string, achievementName: string, progress: number) {
  const { data: ach } = await supabase
    .from('achievements')
    .select('id, goal')
    .eq('name', achievementName)
    .single();
  if (!ach) return;

  const earned = progress >= ach.goal;
  await supabase.from('user_achievements').upsert({
    user_id: userId,
    achievement_id: ach.id,
    progress,
    earned_at: earned ? new Date().toISOString() : null,
  });
}

function brzyckiOneRM(weightKg: number, reps: number): number {
  if (reps <= 0 || weightKg <= 0) return 0;
  if (reps === 1) return weightKg;
  const denom = 1.0278 - 0.0278 * reps;
  if (denom <= 0) return weightKg; // reps ≥ 37: formula breaks down, use raw weight
  return weightKg / denom;
}

export async function fetchPersonalBests(
  userId: string,
): Promise<Record<string, { weightKg: number; reps: number; oneRM: number }>> {
  const { data: sessions } = await supabase
    .from('workout_sessions')
    .select('id')
    .eq('user_id', userId)
    .not('completed_at', 'is', null);

  if (!sessions || sessions.length === 0) return {};

  const { data: sets } = await supabase
    .from('session_sets')
    .select('exercise_id, reps, weight_kg')
    .in('session_id', sessions.map((s) => s.id))
    .eq('completed', true);

  const bests: Record<string, { weightKg: number; reps: number; oneRM: number }> = {};
  for (const s of sets ?? []) {
    const w = s.weight_kg ?? 0;
    const r = s.reps ?? 0;
    if (r <= 0) continue;
    const oneRM = brzyckiOneRM(w, r);
    const existing = bests[s.exercise_id];
    if (!existing || oneRM > existing.oneRM) {
      bests[s.exercise_id] = { weightKg: w, reps: r, oneRM };
    }
  }
  return bests;
}

export async function fetchRecentSets(
  userId: string,
  days = 30,
): Promise<(SessionSet & { started_at: string; exercise_name: string; muscle_group: string | null })[]> {
  const since = new Date(Date.now() - days * 86400000).toISOString();
  const { data: sessions } = await supabase
    .from('workout_sessions')
    .select('id, started_at')
    .eq('user_id', userId)
    .gte('started_at', since)
    .not('completed_at', 'is', null);

  if (!sessions || sessions.length === 0) return [];

  const { data: sets } = await supabase
    .from('session_sets')
    .select('*, exercise:exercises(name, muscle_group)')
    .in(
      'session_id',
      sessions.map((s) => s.id),
    )
    .eq('completed', true);

  return (sets ?? []).map((s: any) => ({
    ...s,
    started_at: sessions.find((sess) => sess.id === s.session_id)?.started_at ?? '',
    exercise_name: s.exercise?.name ?? '',
    muscle_group: s.exercise?.muscle_group ?? null,
  }));
}
