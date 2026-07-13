import { supabase } from '@/lib/supabase';
import type { Parameter, UserParameter } from '@/lib/database.types';

export async function fetchAllParameters(): Promise<Parameter[]> {
  const { data, error } = await supabase
    .from('parameters')
    .select('*')
    .order('name');
  if (error) throw error;
  return data ?? [];
}

export async function fetchUserParameters(userId: string): Promise<UserParameter[]> {
  const { data, error } = await supabase
    .from('user_parameters')
    .select('*, parameter:parameters(*)')
    .eq('user_id', userId)
    .order('position');
  if (error) throw error;
  return data ?? [];
}

export async function addUserParameter(userId: string, parameterId: string, position: number) {
  const { error } = await supabase
    .from('user_parameters')
    .insert({ user_id: userId, parameter_id: parameterId, position });
  if (error) throw error;
}

export async function removeUserParameter(userId: string, parameterId: string) {
  const { error } = await supabase
    .from('user_parameters')
    .delete()
    .eq('user_id', userId)
    .eq('parameter_id', parameterId);
  if (error) throw error;
}

export async function reorderUserParameters(userId: string, orderedIds: string[]) {
  const updates = orderedIds.map((parameterId, position) =>
    supabase
      .from('user_parameters')
      .update({ position })
      .eq('user_id', userId)
      .eq('parameter_id', parameterId),
  );
  await Promise.all(updates);
}

export async function createCustomParameter(
  name: string,
  unit: string,
  inputType: 'number' | 'scale',
): Promise<Parameter> {
  const { data, error } = await supabase
    .from('parameters')
    .insert({ name, unit, input_type: inputType, is_default: false })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function saveCheckinEntries(
  userId: string,
  sessionId: string | null,
  entries: { parameter_id: string; value: number }[],
) {
  const rows = entries.map((e) => ({
    user_id: userId,
    session_id: sessionId,
    parameter_id: e.parameter_id,
    value: e.value,
  }));
  const { error } = await supabase.from('checkin_entries').insert(rows);
  if (error) throw error;
}

export async function fetchCheckinHistory(userId: string, limit = 30) {
  const { data, error } = await supabase
    .from('checkin_entries')
    .select('*, parameter:parameters(name, unit, input_type)')
    .eq('user_id', userId)
    .order('recorded_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data ?? [];
}
