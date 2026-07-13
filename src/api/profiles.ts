import { supabase } from '@/lib/supabase';
import type { Profile } from '@/lib/database.types';

export async function updateProfile(id: string, patch: Partial<Profile>) {
  const { data, error } = await supabase
    .from('profiles')
    // Cast keeps the public `patch: Partial<Profile>` type-safe for callers;
    // supabase-js narrows the internal update arg in a way TS can't infer here.
    .update(patch as never)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

/** Creates the profile row if the auth trigger hasn't run yet (e.g. shared Supabase project). */
export async function completeOnboarding(
  id: string,
  input: { display_name: string; date_of_birth: string; height_cm: number; weight_kg: number },
  email?: string | null,
) {
  const row = {
    id,
    email: email ?? null,
    ...input,
    onboarded: true,
  };

  const { data, error } = await supabase
    .from('profiles')
    .upsert(row as never, { onConflict: 'id' })
    .select()
    .single();

  if (error) throw error;
  return data;
}

/** XP curve: level N needs 500 * N XP. Pure + testable. */
export function levelFromXp(xp: number) {
  let level = 1;
  let remaining = xp;
  let need = 500;
  while (remaining >= need) {
    remaining -= need;
    level += 1;
    need = 500 * level;
  }
  return { level, intoLevel: remaining, needForNext: need };
}
