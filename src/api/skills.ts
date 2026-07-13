import { supabase } from '@/lib/supabase';
import type { Skill, UserSkill } from '@/lib/database.types';

export async function fetchSkills(): Promise<Skill[]> {
  const { data, error } = await supabase
    .from('skills')
    .select('*')
    .order('tier');
  if (error) throw error;
  return data ?? [];
}

export async function fetchUserSkills(userId: string): Promise<UserSkill[]> {
  const { data, error } = await supabase
    .from('user_skills')
    .select('*')
    .eq('user_id', userId);
  if (error) throw error;
  return data ?? [];
}

export async function unlockSkill(userId: string, skillId: string) {
  const { error } = await supabase
    .from('user_skills')
    .insert({ user_id: userId, skill_id: skillId, unlocked_at: new Date().toISOString() });
  if (error) throw error;
}
