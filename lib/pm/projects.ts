import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  Project,
  ProjectMember,
  WorkspaceRole,
  CreateProjectInput,
  UpdateProjectInput,
} from '@/types/pm';

export async function getProjects(supabase: SupabaseClient, workspaceId: string) {
  return supabase
    .from('projects')
    .select('*')
    .eq('workspace_id', workspaceId)
    .order('created_at', { ascending: true });
}

export async function getProject(supabase: SupabaseClient, projectId: string) {
  return supabase
    .from('projects')
    .select('*')
    .eq('id', projectId)
    .single();
}

export async function createProject(supabase: SupabaseClient, input: CreateProjectInput) {
  return supabase
    .from('projects')
    .insert({
      workspace_id: input.workspace_id,
      name: input.name,
      description: input.description ?? null,
      identifier: input.identifier.toUpperCase(),
      color: input.color ?? '#3B82F6',
      icon: input.icon ?? null,
      visibility: input.visibility ?? 'workspace',
    })
    .select()
    .single();
}

export async function updateProject(
  supabase: SupabaseClient,
  projectId: string,
  input: UpdateProjectInput
) {
  return supabase
    .from('projects')
    .update(input)
    .eq('id', projectId)
    .select()
    .single();
}

export async function deleteProject(supabase: SupabaseClient, projectId: string) {
  return supabase.from('projects').delete().eq('id', projectId);
}

export async function getProjectMembers(supabase: SupabaseClient, projectId: string) {
  return supabase
    .from('project_members')
    .select('*')
    .eq('project_id', projectId)
    .order('joined_at', { ascending: true });
}

export async function addProjectMember(
  supabase: SupabaseClient,
  projectId: string,
  userId: string,
  role: WorkspaceRole = 'member'
) {
  return supabase
    .from('project_members')
    .insert({ project_id: projectId, user_id: userId, role })
    .select()
    .single();
}

export async function removeProjectMember(
  supabase: SupabaseClient,
  projectId: string,
  userId: string
) {
  return supabase
    .from('project_members')
    .delete()
    .eq('project_id', projectId)
    .eq('user_id', userId);
}
