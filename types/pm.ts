// ─── Enum Types ───────────────────────────────────────────────────────────────

export type WorkspaceRole = 'owner' | 'admin' | 'member' | 'viewer' | 'guest';
export type InvitationStatus = 'pending' | 'accepted' | 'declined' | 'expired';
export type ProjectStatus = 'active' | 'on_hold' | 'completed' | 'archived';
export type ProjectVisibility = 'private' | 'workspace' | 'public';
export type SprintStatus = 'planning' | 'active' | 'completed' | 'cancelled';
export type EpicStatus = 'backlog' | 'in_progress' | 'completed' | 'cancelled';
export type TaskStatus = 'backlog' | 'todo' | 'in_progress' | 'in_review' | 'done' | 'cancelled';
export type TaskPriority = 'urgent' | 'high' | 'medium' | 'low' | 'none';
export type TaskRelationType = 'blocks' | 'is_blocked_by' | 'duplicates' | 'is_duplicated_by' | 'relates_to' | 'cloned_from';
export type CustomFieldType = 'text' | 'number' | 'date' | 'checkbox' | 'select' | 'multi_select' | 'url' | 'email' | 'phone' | 'currency' | 'rating';

// ─── Row Types ────────────────────────────────────────────────────────────────

export interface Workspace {
  id: string;
  name: string;
  slug: string;
  owner_id: string;
  avatar_url: string | null;
  description: string | null;
  settings: Record<string, unknown>;
  plan: string;
  created_at: string;
  updated_at: string;
}

export interface WorkspaceMember {
  id: string;
  workspace_id: string;
  user_id: string;
  role: WorkspaceRole;
  display_name: string | null;
  avatar_url: string | null;
  joined_at: string;
}

export interface WorkspaceMemberWithUser extends WorkspaceMember {
  user: {
    id: string;
    email: string;
  } | null;
}

export interface WorkspaceInvitation {
  id: string;
  workspace_id: string;
  email: string;
  role: WorkspaceRole;
  invited_by: string | null;
  status: InvitationStatus;
  token: string;
  expires_at: string;
  created_at: string;
}

export interface Project {
  id: string;
  workspace_id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  visibility: ProjectVisibility;
  owner_id: string | null;
  icon: string | null;
  color: string;
  identifier: string;
  settings: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface ProjectMember {
  id: string;
  project_id: string;
  user_id: string;
  role: WorkspaceRole;
  joined_at: string;
}

export interface Sprint {
  id: string;
  workspace_id: string;
  project_id: string | null;
  name: string;
  goal: string | null;
  start_date: string;
  end_date: string;
  status: SprintStatus;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface Epic {
  id: string;
  workspace_id: string;
  project_id: string;
  title: string;
  description: string | null;
  status: EpicStatus;
  owner_id: string | null;
  start_date: string | null;
  due_date: string | null;
  color: string;
  progress: number;
  created_at: string;
  updated_at: string;
}

export interface Label {
  id: string;
  workspace_id: string;
  project_id: string | null;
  name: string;
  color: string;
  created_at: string;
}

export interface Task {
  id: string;
  workspace_id: string;
  project_id: string | null;
  sprint_id: string | null;
  epic_id: string | null;
  parent_task_id: string | null;
  sequence_number: number;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  assignee_id: string | null;
  reporter_id: string;
  estimate_points: number | null;
  time_estimate_minutes: number | null;
  time_spent_minutes: number;
  start_date: string | null;
  due_date: string | null;
  completed_at: string | null;
  position: number;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface TaskWithRelations extends Task {
  labels: Label[];
  assignee: { id: string; email: string; display_name?: string } | null;
  epic: Pick<Epic, 'id' | 'title' | 'color'> | null;
  comment_count?: number;
  subtask_count?: number;
}

export interface TaskRelation {
  id: string;
  source_task_id: string;
  target_task_id: string;
  relation_type: TaskRelationType;
  created_by: string | null;
  created_at: string;
}

export interface TaskRelationWithTask extends TaskRelation {
  related_task: Pick<Task, 'id' | 'title' | 'status' | 'priority' | 'sequence_number'>;
}

export interface TaskComment {
  id: string;
  task_id: string;
  author_id: string;
  content: string;
  parent_comment_id: string | null;
  is_edited: boolean;
  edited_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TaskCommentWithAuthor extends TaskComment {
  author: { id: string; email: string; display_name?: string } | null;
  replies?: TaskCommentWithAuthor[];
}

export interface TaskAttachment {
  id: string;
  task_id: string;
  uploaded_by: string;
  name: string;
  file_url: string;
  file_size_bytes: number | null;
  mime_type: string | null;
  created_at: string;
}

export interface CustomField {
  id: string;
  workspace_id: string;
  project_id: string | null;
  name: string;
  field_type: CustomFieldType;
  options: unknown[];
  is_required: boolean;
  position: number;
  created_at: string;
}

export interface CustomFieldValue {
  id: string;
  task_id: string;
  custom_field_id: string;
  value: unknown;
  created_at: string;
  updated_at: string;
}

export interface CustomFieldWithValue extends CustomField {
  value?: CustomFieldValue;
}

export interface Page {
  id: string;
  workspace_id: string;
  project_id: string | null;
  parent_id: string | null;
  title: string;
  content: unknown;
  icon: string | null;
  cover_url: string | null;
  author_id: string;
  is_published: boolean;
  position: number;
  created_at: string;
  updated_at: string;
}

export interface PageWithChildren extends Page {
  children?: PageWithChildren[];
}

export interface TaskActivity {
  id: string;
  task_id: string;
  actor_id: string | null;
  action: string;
  old_value: unknown;
  new_value: unknown;
  created_at: string;
}

export interface TaskActivityWithActor extends TaskActivity {
  actor: { id: string; email: string; display_name?: string } | null;
}

// ─── Input Types ──────────────────────────────────────────────────────────────

export interface CreateWorkspaceInput {
  name: string;
  slug: string;
  description?: string;
  avatar_url?: string;
}

export interface UpdateWorkspaceInput {
  name?: string;
  slug?: string;
  description?: string;
  avatar_url?: string;
  settings?: Record<string, unknown>;
}

export interface CreateProjectInput {
  workspace_id: string;
  name: string;
  description?: string;
  identifier: string;
  color?: string;
  icon?: string;
  visibility?: ProjectVisibility;
}

export interface UpdateProjectInput {
  name?: string;
  description?: string;
  status?: ProjectStatus;
  visibility?: ProjectVisibility;
  color?: string;
  icon?: string;
  settings?: Record<string, unknown>;
}

export interface CreateTaskInput {
  workspace_id: string;
  project_id: string;
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  assignee_id?: string;
  reporter_id: string;
  epic_id?: string;
  sprint_id?: string;
  parent_task_id?: string;
  due_date?: string;
  estimate_points?: number;
}

export interface UpdateTaskInput {
  title?: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  assignee_id?: string | null;
  epic_id?: string | null;
  sprint_id?: string | null;
  parent_task_id?: string | null;
  due_date?: string | null;
  start_date?: string | null;
  estimate_points?: number | null;
  time_estimate_minutes?: number | null;
  position?: number;
}

export interface CreateEpicInput {
  workspace_id: string;
  project_id: string;
  title: string;
  description?: string;
  status?: EpicStatus;
  owner_id?: string;
  start_date?: string;
  due_date?: string;
  color?: string;
}

export interface UpdateEpicInput {
  title?: string;
  description?: string;
  status?: EpicStatus;
  owner_id?: string | null;
  start_date?: string | null;
  due_date?: string | null;
  color?: string;
  progress?: number;
}

export interface CreateLabelInput {
  workspace_id: string;
  project_id?: string;
  name: string;
  color: string;
}

export interface UpdateLabelInput {
  name?: string;
  color?: string;
}

export interface CreateCommentInput {
  task_id: string;
  author_id: string;
  content: string;
  parent_comment_id?: string;
}

export interface CreateCustomFieldInput {
  workspace_id: string;
  project_id?: string;
  name: string;
  field_type: CustomFieldType;
  options?: unknown[];
  is_required?: boolean;
  position?: number;
}

export interface UpdateCustomFieldInput {
  name?: string;
  options?: unknown[];
  is_required?: boolean;
  position?: number;
}

export interface CreatePageInput {
  workspace_id: string;
  project_id?: string;
  parent_id?: string;
  title?: string;
  author_id: string;
  icon?: string;
}

export interface UpdatePageInput {
  title?: string;
  content?: unknown;
  icon?: string | null;
  cover_url?: string | null;
  is_published?: boolean;
  position?: number;
  parent_id?: string | null;
}
