import type { SupabaseClient } from '@supabase/supabase-js';
import type { CreateEpicInput, UpdateEpicInput } from '@/types/pm';

export async function getEpics(supabase: SupabaseClient, projectId: string) {
  return supabase
    .from('epics')
    .select('*')
    .eq('project_id', projectId)
    .order('created_at', { ascending: true });
}

export async function getEpic(supabase: SupabaseClient, epicId: string) {
  return supabase
    .from('epics')
    .select('*')
    .eq('id', epicId)
    .single();
}

export async function createEpic(supabase: SupabaseClient, input: CreateEpicInput) {
  return supabase
    .from('epics')
    .insert({
      workspace_id: input.workspace_id,
      project_id: input.project_id,
      title: input.title,
      description: input.description ?? null,
      status: input.status ?? 'backlog',
      owner_id: input.owner_id ?? null,
      start_date: input.start_date ?? null,
      due_date: input.due_date ?? null,
      color: input.color ?? '#8B5CF6',
    })
    .select()
    .single();
}

export async function updateEpic(
  supabase: SupabaseClient,
  epicId: string,
  input: UpdateEpicInput
) {
  return supabase
    .from('epics')
    .update(input)
    .eq('id', epicId)
    .select()
    .single();
}

export async function deleteEpic(supabase: SupabaseClient, epicId: string) {
  return supabase.from('epics').delete().eq('id', epicId);
}

export async function getEpicTasks(supabase: SupabaseClient, epicId: string) {
  return supabase
    .from('tasks')
    .select('*')
    .eq('epic_id', epicId)
    .order('position', { ascending: true });
}

/** Recompute epic progress from done tasks ratio and persist it */
export async function refreshEpicProgress(supabase: SupabaseClient, epicId: string) {
  const { data: tasks } = await supabase
    .from('tasks')
    .select('status')
    .eq('epic_id', epicId);

  if (!tasks || tasks.length === 0) return;

  const done = tasks.filter((t) => t.status === 'done').length;
  const progress = Math.round((done / tasks.length) * 100);

  return supabase.from('epics').update({ progress }).eq('id', epicId);
}
