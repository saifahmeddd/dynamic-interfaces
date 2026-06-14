import type { SupabaseClient } from '@supabase/supabase-js';
import type { CreatePageInput, UpdatePageInput } from '@/types/pm';

export async function getPages(
  supabase: SupabaseClient,
  workspaceId: string,
  projectId?: string
) {
  let query = supabase
    .from('pages')
    .select('*')
    .eq('workspace_id', workspaceId)
    .order('position', { ascending: true });

  if (projectId) {
    query = query.eq('project_id', projectId);
  }

  return query;
}

export async function getPage(supabase: SupabaseClient, pageId: string) {
  return supabase.from('pages').select('*').eq('id', pageId).single();
}

export async function createPage(supabase: SupabaseClient, input: CreatePageInput) {
  return supabase
    .from('pages')
    .insert({
      workspace_id: input.workspace_id,
      project_id: input.project_id ?? null,
      parent_id: input.parent_id ?? null,
      title: input.title ?? 'Untitled',
      author_id: input.author_id,
      icon: input.icon ?? null,
      content: null,
    })
    .select()
    .single();
}

export async function updatePage(
  supabase: SupabaseClient,
  pageId: string,
  input: UpdatePageInput
) {
  return supabase
    .from('pages')
    .update(input)
    .eq('id', pageId)
    .select()
    .single();
}

export async function deletePage(supabase: SupabaseClient, pageId: string) {
  return supabase.from('pages').delete().eq('id', pageId);
}

export async function getChildPages(supabase: SupabaseClient, parentPageId: string) {
  return supabase
    .from('pages')
    .select('*')
    .eq('parent_id', parentPageId)
    .order('position', { ascending: true });
}
