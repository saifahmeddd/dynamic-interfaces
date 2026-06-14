import type { SupabaseClient } from '@supabase/supabase-js';

export async function getNotifications(supabase: SupabaseClient, recipientId: string) {
  return supabase
    .from('notifications')
    .select('*')
    .eq('recipient_id', recipientId)
    .order('created_at', { ascending: false });
}

export async function markAsRead(supabase: SupabaseClient, notificationId: string) {
  return supabase
    .from('notifications')
    .update({ is_read: true, read_at: new Date().toISOString() })
    .eq('id', notificationId)
    .select()
    .single();
}

export async function deleteNotification(supabase: SupabaseClient, notificationId: string) {
  return supabase.from('notifications').delete().eq('id', notificationId);
}

export async function clearAllNotifications(supabase: SupabaseClient, recipientId: string) {
  return supabase.from('notifications').delete().eq('recipient_id', recipientId);
}
