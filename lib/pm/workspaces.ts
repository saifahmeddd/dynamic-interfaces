import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  Workspace,
  WorkspaceMember,
  WorkspaceMemberWithUser,
  WorkspaceInvitation,
  WorkspaceRole,
  CreateWorkspaceInput,
  UpdateWorkspaceInput,
} from '@/types/pm';

export async function getWorkspacesForUser(supabase: SupabaseClient, userId: string) {
  const { data: memberRows, error: memberError } = await supabase
    .from('workspace_members')
    .select('workspace_id')
    .eq('user_id', userId);

  if (memberError) return { data: null, error: memberError };

  const workspaceIds = memberRows?.map((r) => r.workspace_id) ?? [];
  if (workspaceIds.length === 0) return { data: [] as Workspace[], error: null };

  return supabase
    .from('workspaces')
    .select('*')
    .in('id', workspaceIds)
    .order('created_at', { ascending: true });
}

export async function getWorkspace(supabase: SupabaseClient, workspaceId: string) {
  return supabase
    .from('workspaces')
    .select('*')
    .eq('id', workspaceId)
    .single();
}

export async function createWorkspace(
  supabase: SupabaseClient,
  input: CreateWorkspaceInput & { owner_id: string }
) {
  const { data: workspace, error } = await supabase
    .from('workspaces')
    .insert({
      name: input.name,
      slug: input.slug,
      owner_id: input.owner_id,
      description: input.description ?? null,
      avatar_url: input.avatar_url ?? null,
    })
    .select()
    .single();

  if (error) return { data: null, error };

  // Add creator as owner member
  const { error: memberError } = await supabase
    .from('workspace_members')
    .insert({
      workspace_id: workspace.id,
      user_id: input.owner_id,
      role: 'owner' as WorkspaceRole,
    });

  if (memberError) return { data: null, error: memberError };

  return { data: workspace as Workspace, error: null };
}

export async function updateWorkspace(
  supabase: SupabaseClient,
  workspaceId: string,
  input: UpdateWorkspaceInput
) {
  return supabase
    .from('workspaces')
    .update(input)
    .eq('id', workspaceId)
    .select()
    .single();
}

export async function deleteWorkspace(supabase: SupabaseClient, workspaceId: string) {
  return supabase.from('workspaces').delete().eq('id', workspaceId);
}

export async function getWorkspaceMembers(supabase: SupabaseClient, workspaceId: string) {
  return supabase
    .from('workspace_members')
    .select('*')
    .eq('workspace_id', workspaceId)
    .order('joined_at', { ascending: true });
}

export async function inviteMember(
  supabase: SupabaseClient,
  workspaceId: string,
  email: string,
  role: WorkspaceRole,
  invitedBy?: string
) {
  return supabase
    .from('workspace_invitations')
    .insert({
      workspace_id: workspaceId,
      email,
      role,
      invited_by: invitedBy ?? null,
    })
    .select()
    .single();
}

export async function removeMember(
  supabase: SupabaseClient,
  workspaceId: string,
  userId: string
) {
  return supabase
    .from('workspace_members')
    .delete()
    .eq('workspace_id', workspaceId)
    .eq('user_id', userId);
}

export async function updateMemberRole(
  supabase: SupabaseClient,
  workspaceId: string,
  userId: string,
  newRole: WorkspaceRole
) {
  return supabase
    .from('workspace_members')
    .update({ role: newRole })
    .eq('workspace_id', workspaceId)
    .eq('user_id', userId)
    .select()
    .single();
}

export async function getPendingInvitations(supabase: SupabaseClient, workspaceId: string) {
  return supabase
    .from('workspace_invitations')
    .select('*')
    .eq('workspace_id', workspaceId)
    .eq('status', 'pending')
    .order('created_at', { ascending: false });
}

export async function cancelInvitation(supabase: SupabaseClient, invitationId: string) {
  return supabase
    .from('workspace_invitations')
    .update({ status: 'expired' })
    .eq('id', invitationId);
}
