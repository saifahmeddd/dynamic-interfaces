import type { SupabaseClient } from '@supabase/supabase-js';

export async function getAttachments(supabase: SupabaseClient, taskId: string) {
  return supabase
    .from('task_attachments')
    .select('*')
    .eq('task_id', taskId)
    .order('created_at', { ascending: false });
}

export async function uploadAttachment(
  supabase: SupabaseClient,
  taskId: string,
  uploadedBy: string,
  file: File
) {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storagePath = `${taskId}/${Date.now()}_${safeName}`;

  const { error: uploadError } = await supabase.storage
    .from('task-attachments')
    .upload(storagePath, file, { upsert: false });

  if (uploadError) return { data: null, error: uploadError };

  const { data: urlData } = supabase.storage
    .from('task-attachments')
    .getPublicUrl(storagePath);

  return supabase
    .from('task_attachments')
    .insert({
      task_id: taskId,
      uploaded_by: uploadedBy,
      name: file.name,
      file_url: urlData.publicUrl,
      file_size_bytes: file.size,
      mime_type: file.type || null,
    })
    .select()
    .single();
}

export async function deleteAttachment(
  supabase: SupabaseClient,
  attachmentId: string,
  fileUrl: string
) {
  // Extract storage path from URL
  const url = new URL(fileUrl);
  const pathParts = url.pathname.split('/task-attachments/');
  const storagePath = pathParts[1];

  if (storagePath) {
    await supabase.storage.from('task-attachments').remove([storagePath]);
  }

  return supabase.from('task_attachments').delete().eq('id', attachmentId);
}
