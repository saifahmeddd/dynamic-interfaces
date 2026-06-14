import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  Task,
  TaskStatus,
  TaskRelationType,
  CreateTaskInput,
  UpdateTaskInput,
} from '@/types/pm';

interface GetTasksFilters {
  status?: TaskStatus;
  assigneeId?: string;
  epicId?: string;
  sprintId?: string;
  parentTaskId?: string | null;
}

export async function getTasks(
  supabase: SupabaseClient,
  projectId: string,
  filters: GetTasksFilters = {}
) {
  let query = supabase
    .from('tasks')
    .select(`
      *,
      labels:task_labels(label:labels(*)),
      epic:epics(id, title, color)
    `)
    .eq('project_id', projectId)
    .order('position', { ascending: true })
    .order('created_at', { ascending: false });

  if (filters.status) query = query.eq('status', filters.status);
  if (filters.assigneeId) query = query.eq('assignee_id', filters.assigneeId);
  if (filters.epicId) query = query.eq('epic_id', filters.epicId);
  if (filters.sprintId) query = query.eq('sprint_id', filters.sprintId);
  if (filters.parentTaskId !== undefined) {
    if (filters.parentTaskId === null) {
      query = query.is('parent_task_id', null);
    } else {
      query = query.eq('parent_task_id', filters.parentTaskId);
    }
  }

  return query;
}

export async function getTask(supabase: SupabaseClient, taskId: string) {
  return supabase
    .from('tasks')
    .select(`
      *,
      labels:task_labels(label:labels(*)),
      epic:epics(id, title, color)
    `)
    .eq('id', taskId)
    .single();
}

export async function createTask(supabase: SupabaseClient, input: CreateTaskInput) {
  return supabase
    .from('tasks')
    .insert({
      workspace_id: input.workspace_id,
      project_id: input.project_id,
      title: input.title,
      description: input.description ?? null,
      status: input.status ?? 'backlog',
      priority: input.priority ?? 'none',
      assignee_id: input.assignee_id ?? null,
      reporter_id: input.reporter_id,
      epic_id: input.epic_id ?? null,
      sprint_id: input.sprint_id ?? null,
      parent_task_id: input.parent_task_id ?? null,
      due_date: input.due_date ?? null,
      estimate_points: input.estimate_points ?? null,
    })
    .select()
    .single();
}

export async function updateTask(
  supabase: SupabaseClient,
  taskId: string,
  input: UpdateTaskInput
) {
  return supabase
    .from('tasks')
    .update(input)
    .eq('id', taskId)
    .select()
    .single();
}

export async function deleteTask(supabase: SupabaseClient, taskId: string) {
  return supabase.from('tasks').delete().eq('id', taskId);
}

export async function updateTaskStatus(
  supabase: SupabaseClient,
  taskId: string,
  status: TaskStatus
) {
  const updates: Partial<Task> = { status };
  if (status === 'done') {
    updates.completed_at = new Date().toISOString();
  } else {
    updates.completed_at = null;
  }
  return supabase.from('tasks').update(updates).eq('id', taskId).select().single();
}

export async function updateTaskPosition(
  supabase: SupabaseClient,
  taskId: string,
  position: number
) {
  return supabase
    .from('tasks')
    .update({ position })
    .eq('id', taskId)
    .select()
    .single();
}

export async function getSubtasks(supabase: SupabaseClient, parentTaskId: string) {
  return supabase
    .from('tasks')
    .select('*')
    .eq('parent_task_id', parentTaskId)
    .order('position', { ascending: true });
}

export async function addTaskRelation(
  supabase: SupabaseClient,
  sourceTaskId: string,
  targetTaskId: string,
  relationType: TaskRelationType,
  createdBy?: string
) {
  return supabase
    .from('task_relations')
    .insert({
      source_task_id: sourceTaskId,
      target_task_id: targetTaskId,
      relation_type: relationType,
      created_by: createdBy ?? null,
    })
    .select()
    .single();
}

export async function removeTaskRelation(
  supabase: SupabaseClient,
  sourceTaskId: string,
  targetTaskId: string,
  relationType: TaskRelationType
) {
  return supabase
    .from('task_relations')
    .delete()
    .eq('source_task_id', sourceTaskId)
    .eq('target_task_id', targetTaskId)
    .eq('relation_type', relationType);
}

export async function getTaskRelations(supabase: SupabaseClient, taskId: string) {
  const [asSource, asTarget] = await Promise.all([
    supabase
      .from('task_relations')
      .select(`*, related_task:target_task_id(id, title, status, priority, sequence_number)`)
      .eq('source_task_id', taskId),
    supabase
      .from('task_relations')
      .select(`*, related_task:source_task_id(id, title, status, priority, sequence_number)`)
      .eq('target_task_id', taskId),
  ]);
  return { asSource: asSource.data ?? [], asTarget: asTarget.data ?? [] };
}

export async function addTaskWatcher(
  supabase: SupabaseClient,
  taskId: string,
  userId: string
) {
  return supabase
    .from('task_watchers')
    .upsert({ task_id: taskId, user_id: userId });
}

export async function removeTaskWatcher(
  supabase: SupabaseClient,
  taskId: string,
  userId: string
) {
  return supabase
    .from('task_watchers')
    .delete()
    .eq('task_id', taskId)
    .eq('user_id', userId);
}

export async function addTaskLabel(
  supabase: SupabaseClient,
  taskId: string,
  labelId: string
) {
  return supabase
    .from('task_labels')
    .upsert({ task_id: taskId, label_id: labelId });
}

export async function removeTaskLabel(
  supabase: SupabaseClient,
  taskId: string,
  labelId: string
) {
  return supabase
    .from('task_labels')
    .delete()
    .eq('task_id', taskId)
    .eq('label_id', labelId);
}

export async function logActivity(
  supabase: SupabaseClient,
  taskId: string,
  actorId: string | null,
  action: string,
  oldValue?: unknown,
  newValue?: unknown
) {
  return supabase.from('task_activities').insert({
    task_id: taskId,
    actor_id: actorId,
    action,
    old_value: oldValue ?? null,
    new_value: newValue ?? null,
  });
}

export async function getTaskActivities(supabase: SupabaseClient, taskId: string) {
  return supabase
    .from('task_activities')
    .select('*')
    .eq('task_id', taskId)
    .order('created_at', { ascending: false });
}
