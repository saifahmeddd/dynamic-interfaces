import type { SupabaseClient } from '@supabase/supabase-js';
import type { CreateCustomFieldInput, UpdateCustomFieldInput } from '@/types/pm';

export async function getCustomFields(
  supabase: SupabaseClient,
  workspaceId: string,
  projectId?: string
) {
  let query = supabase
    .from('custom_fields')
    .select('*')
    .eq('workspace_id', workspaceId)
    .order('position', { ascending: true });

  if (projectId) {
    query = query.or(`project_id.is.null,project_id.eq.${projectId}`);
  } else {
    query = query.is('project_id', null);
  }

  return query;
}

export async function createCustomField(
  supabase: SupabaseClient,
  input: CreateCustomFieldInput
) {
  return supabase
    .from('custom_fields')
    .insert({
      workspace_id: input.workspace_id,
      project_id: input.project_id ?? null,
      name: input.name,
      field_type: input.field_type,
      options: input.options ?? [],
      is_required: input.is_required ?? false,
      position: input.position ?? 0,
    })
    .select()
    .single();
}

export async function updateCustomField(
  supabase: SupabaseClient,
  fieldId: string,
  input: UpdateCustomFieldInput
) {
  return supabase
    .from('custom_fields')
    .update(input)
    .eq('id', fieldId)
    .select()
    .single();
}

export async function deleteCustomField(supabase: SupabaseClient, fieldId: string) {
  return supabase.from('custom_fields').delete().eq('id', fieldId);
}

export async function getCustomFieldValues(supabase: SupabaseClient, taskId: string) {
  return supabase
    .from('custom_field_values')
    .select('*, field:custom_fields(*)')
    .eq('task_id', taskId);
}

export async function setCustomFieldValue(
  supabase: SupabaseClient,
  taskId: string,
  fieldId: string,
  value: unknown
) {
  return supabase
    .from('custom_field_values')
    .upsert(
      { task_id: taskId, custom_field_id: fieldId, value },
      { onConflict: 'task_id,custom_field_id' }
    )
    .select()
    .single();
}
