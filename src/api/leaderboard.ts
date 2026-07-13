import { supabase } from '@/lib/supabase';
import type { LeaderboardRow } from '@/lib/database.types';

export async function fetchLeaderboard(limit = 50): Promise<LeaderboardRow[]> {
  const { data, error } = await supabase
    .from('leaderboard')
    .select('*')
    .order('rank', { ascending: true })
    .limit(limit);
  if (error) throw error;
  return data ?? [];
}
