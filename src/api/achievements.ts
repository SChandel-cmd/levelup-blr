import { supabase } from '@/lib/supabase';
import type { Achievement, UserAchievement } from '@/lib/database.types';

const DEFAULT_ACHIEVEMENTS = [
  { name: 'First Blood',   description: 'Complete your first workout.',          points: 50,  goal: 1  },
  { name: 'Consistency I', description: 'Hit a 7-day streak.',                   points: 100, goal: 7  },
  { name: 'Century',       description: 'Log 100 total sets.',                   points: 250, goal: 100 },
  { name: 'Iron Will',     description: 'Complete 25 workouts.',                 points: 300, goal: 25 },
  { name: 'Rank Climber',  description: 'Reach the top 10 on the leaderboard.',  points: 400, goal: 1  },
  { name: 'Early Riser',   description: 'Log 10 morning sessions.',              points: 150, goal: 10 },
  { name: 'Heavy Lifter',  description: 'Log a set heavier than 100kg.',         points: 200, goal: 1  },
];

export async function fetchAchievements(): Promise<Achievement[]> {
  const { data, error } = await supabase.from('achievements').select('*').order('points');
  if (error) throw error;
  if ((data ?? []).length === 0) {
    // Seed defaults on first load so trophies page is never empty
    const { data: inserted } = await supabase
      .from('achievements')
      .insert(DEFAULT_ACHIEVEMENTS)
      .select();
    return inserted ?? [];
  }
  return data ?? [];
}

export async function fetchUserAchievements(userId: string): Promise<UserAchievement[]> {
  const { data, error } = await supabase
    .from('user_achievements')
    .select('*, achievement:achievements(*)')
    .eq('user_id', userId);
  if (error) throw error;
  return data ?? [];
}

export type AchievementWithState = Achievement & {
  progress: number;
  earned: boolean;
  earned_at: string | null;
};

export async function fetchAchievementsWithState(userId: string): Promise<AchievementWithState[]> {
  const [all, user] = await Promise.all([
    fetchAchievements(),
    fetchUserAchievements(userId),
  ]);
  return all.map((a) => {
    const ua = user.find((u) => u.achievement_id === a.id);
    return {
      ...a,
      progress: ua?.progress ?? 0,
      earned: !!ua?.earned_at,
      earned_at: ua?.earned_at ?? null,
    };
  });
}
