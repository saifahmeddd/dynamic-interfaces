import type { SupabaseClient } from '@supabase/supabase-js';
import type { Sprint, SprintStatus } from '@/types/pm';

export interface CreateSprintInput {
  workspace_id: string;
  project_id?: string | null;
  name: string;
  goal?: string | null;
  start_date: string;
  end_date: string;
  status?: SprintStatus;
  created_by?: string | null;
}

export interface UpdateSprintInput {
  name?: string;
  goal?: string | null;
  start_date?: string;
  end_date?: string;
  status?: SprintStatus;
}

export async function getSprints(
  supabase: SupabaseClient,
  workspaceId: string,
  projectId?: string
) {
  let query = supabase
    .from('sprints')
    .select('*')
    .eq('workspace_id', workspaceId)
    .order('start_date', { ascending: true });

  if (projectId) {
    query = query.eq('project_id', projectId);
  }

  return query;
}

export async function getSprint(supabase: SupabaseClient, sprintId: string) {
  return supabase
    .from('sprints')
    .select('*')
    .eq('id', sprintId)
    .single();
}

export async function createSprint(supabase: SupabaseClient, input: CreateSprintInput) {
  return supabase
    .from('sprints')
    .insert({
      workspace_id: input.workspace_id,
      project_id: input.project_id ?? null,
      name: input.name,
      goal: input.goal ?? null,
      start_date: input.start_date,
      end_date: input.end_date,
      status: input.status ?? 'planning',
      created_by: input.created_by ?? null,
    })
    .select()
    .single();
}

export async function updateSprint(
  supabase: SupabaseClient,
  sprintId: string,
  input: UpdateSprintInput
) {
  return supabase
    .from('sprints')
    .update(input)
    .eq('id', sprintId)
    .select()
    .single();
}

export async function deleteSprint(supabase: SupabaseClient, sprintId: string) {
  return supabase.from('sprints').delete().eq('id', sprintId);
}
