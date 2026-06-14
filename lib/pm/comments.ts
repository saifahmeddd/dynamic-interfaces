import type { SupabaseClient } from '@supabase/supabase-js';
import type { CreateCommentInput } from '@/types/pm';

export async function getComments(supabase: SupabaseClient, taskId: string) {
  return supabase
    .from('task_comments')
    .select('*')
    .eq('task_id', taskId)
    .order('created_at', { ascending: true });
}

export async function createComment(
  supabase: SupabaseClient,
  input: CreateCommentInput
) {
  return supabase
    .from('task_comments')
    .insert({
      task_id: input.task_id,
      author_id: input.author_id,
      content: input.content,
      parent_comment_id: input.parent_comment_id ?? null,
    })
    .select()
    .single();
}

export async function updateComment(
  supabase: SupabaseClient,
  commentId: string,
  content: string
) {
  return supabase
    .from('task_comments')
    .update({ content, is_edited: true, edited_at: new Date().toISOString() })
    .eq('id', commentId)
    .select()
    .single();
}

export async function deleteComment(supabase: SupabaseClient, commentId: string) {
  return supabase.from('task_comments').delete().eq('id', commentId);
}
