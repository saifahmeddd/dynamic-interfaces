import type { SupabaseClient } from '@supabase/supabase-js';
import type { CreateLabelInput, UpdateLabelInput } from '@/types/pm';

export async function getLabels(
  supabase: SupabaseClient,
  workspaceId: string,
  projectId?: string
) {
  let query = supabase
    .from('labels')
    .select('*')
    .eq('workspace_id', workspaceId)
    .order('name', { ascending: true });

  if (projectId) {
    // workspace-level labels + project-level labels
    query = query.or(`project_id.is.null,project_id.eq.${projectId}`);
  } else {
    query = query.is('project_id', null);
  }

  return query;
}

export async function createLabel(supabase: SupabaseClient, input: CreateLabelInput) {
  return supabase
    .from('labels')
    .insert({
      workspace_id: input.workspace_id,
      project_id: input.project_id ?? null,
      name: input.name,
      color: input.color,
    })
    .select()
    .single();
}

export async function updateLabel(
  supabase: SupabaseClient,
  labelId: string,
  input: UpdateLabelInput
) {
  return supabase
    .from('labels')
    .update(input)
    .eq('id', labelId)
    .select()
    .single();
}

export async function deleteLabel(supabase: SupabaseClient, labelId: string) {
  return supabase.from('labels').delete().eq('id', labelId);
}
