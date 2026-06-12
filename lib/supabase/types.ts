/**
 * Supabase database types — dynamic-interfaces
 *
 * To regenerate after schema changes, run:
 *   npx supabase gen types typescript --project-id <your-project-id> > lib/supabase/types.ts
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

// ─── Enum Literals ────────────────────────────────────────────────────────────

export type WorkspaceRole       = "owner" | "admin" | "member" | "viewer" | "guest";
export type InvitationStatus    = "pending" | "accepted" | "declined" | "expired";
export type ProjectStatus       = "active" | "on_hold" | "completed" | "archived";
export type ProjectVisibility   = "private" | "workspace" | "public";
export type SprintStatus        = "planning" | "active" | "completed" | "cancelled";
export type EpicStatus          = "backlog" | "in_progress" | "completed" | "cancelled";
export type TaskStatus          = "backlog" | "todo" | "in_progress" | "in_review" | "done" | "cancelled";
export type TaskPriority        = "urgent" | "high" | "medium" | "low" | "none";
export type TaskRelationType    = "blocks" | "is_blocked_by" | "duplicates" | "is_duplicated_by" | "relates_to" | "cloned_from";
export type CustomFieldType     = "text" | "number" | "date" | "checkbox" | "select" | "multi_select" | "url" | "email" | "phone" | "currency" | "rating";
export type NotificationType    =
  | "task_assigned" | "task_unassigned" | "task_comment" | "task_mentioned"
  | "task_status_changed" | "task_due_soon" | "task_overdue"
  | "sprint_started" | "sprint_completed"
  | "workspace_invitation" | "workspace_role_changed";

// ─── Database Interface ───────────────────────────────────────────────────────

export interface Database {
  public: {
    Tables: {

      // ── 1. Workspaces ────────────────────────────────────────────────────
      workspaces: {
        Row: {
          id:          string;
          name:        string;
          slug:        string;
          owner_id:    string;
          avatar_url:  string | null;
          description: string | null;
          settings:    Json;
          plan:        string;
          created_at:  string;
          updated_at:  string;
        };
        Insert: {
          id?:         string;
          name:        string;
          slug:        string;
          owner_id:    string;
          avatar_url?: string | null;
          description?: string | null;
          settings?:   Json;
          plan?:       string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?:        string;
          slug?:        string;
          avatar_url?:  string | null;
          description?: string | null;
          settings?:    Json;
          plan?:        string;
          updated_at?:  string;
        };
      };

      // ── 2. Workspace Members ─────────────────────────────────────────────
      workspace_members: {
        Row: {
          id:           string;
          workspace_id: string;
          user_id:      string;
          role:         WorkspaceRole;
          display_name: string | null;
          avatar_url:   string | null;
          joined_at:    string;
        };
        Insert: {
          id?:          string;
          workspace_id: string;
          user_id:      string;
          role?:        WorkspaceRole;
          display_name?: string | null;
          avatar_url?:  string | null;
          joined_at?:   string;
        };
        Update: {
          role?:         WorkspaceRole;
          display_name?: string | null;
          avatar_url?:   string | null;
        };
      };

      // ── 3. Workspace Invitations ─────────────────────────────────────────
      workspace_invitations: {
        Row: {
          id:           string;
          workspace_id: string;
          email:        string;
          role:         WorkspaceRole;
          invited_by:   string | null;
          status:       InvitationStatus;
          token:        string;
          expires_at:   string;
          created_at:   string;
        };
        Insert: {
          id?:          string;
          workspace_id: string;
          email:        string;
          role?:        WorkspaceRole;
          invited_by?:  string | null;
          status?:      InvitationStatus;
          token?:       string;
          expires_at?:  string;
          created_at?:  string;
        };
        Update: {
          status?:     InvitationStatus;
          expires_at?: string;
        };
      };

      // ── 4. Projects ──────────────────────────────────────────────────────
      projects: {
        Row: {
          id:           string;
          workspace_id: string;
          name:         string;
          description:  string | null;
          status:       ProjectStatus;
          visibility:   ProjectVisibility;
          owner_id:     string | null;
          icon:         string | null;
          color:        string | null;
          identifier:   string;
          settings:     Json;
          created_at:   string;
          updated_at:   string;
        };
        Insert: {
          id?:          string;
          workspace_id: string;
          name:         string;
          description?: string | null;
          status?:      ProjectStatus;
          visibility?:  ProjectVisibility;
          owner_id?:    string | null;
          icon?:        string | null;
          color?:       string | null;
          identifier:   string;
          settings?:    Json;
          created_at?:  string;
          updated_at?:  string;
        };
        Update: {
          name?:        string;
          description?: string | null;
          status?:      ProjectStatus;
          visibility?:  ProjectVisibility;
          owner_id?:    string | null;
          icon?:        string | null;
          color?:       string | null;
          settings?:    Json;
          updated_at?:  string;
        };
      };

      // ── 5. Project Members ───────────────────────────────────────────────
      project_members: {
        Row: {
          id:         string;
          project_id: string;
          user_id:    string;
          role:       WorkspaceRole;
          joined_at:  string;
        };
        Insert: {
          id?:        string;
          project_id: string;
          user_id:    string;
          role?:      WorkspaceRole;
          joined_at?: string;
        };
        Update: {
          role?: WorkspaceRole;
        };
      };

      // ── 6. Sprints ───────────────────────────────────────────────────────
      sprints: {
        Row: {
          id:           string;
          workspace_id: string;
          project_id:   string | null;
          name:         string;
          goal:         string | null;
          start_date:   string;
          end_date:     string;
          status:       SprintStatus;
          created_by:   string | null;
          created_at:   string;
          updated_at:   string;
        };
        Insert: {
          id?:          string;
          workspace_id: string;
          project_id?:  string | null;
          name:         string;
          goal?:        string | null;
          start_date:   string;
          end_date:     string;
          status?:      SprintStatus;
          created_by?:  string | null;
          created_at?:  string;
          updated_at?:  string;
        };
        Update: {
          name?:       string;
          goal?:       string | null;
          start_date?: string;
          end_date?:   string;
          status?:     SprintStatus;
          updated_at?: string;
        };
      };

      // ── 7. Epics ─────────────────────────────────────────────────────────
      epics: {
        Row: {
          id:           string;
          workspace_id: string;
          project_id:   string;
          title:        string;
          description:  string | null;
          status:       EpicStatus;
          owner_id:     string | null;
          start_date:   string | null;
          due_date:     string | null;
          color:        string | null;
          progress:     number;
          created_at:   string;
          updated_at:   string;
        };
        Insert: {
          id?:          string;
          workspace_id: string;
          project_id:   string;
          title:        string;
          description?: string | null;
          status?:      EpicStatus;
          owner_id?:    string | null;
          start_date?:  string | null;
          due_date?:    string | null;
          color?:       string | null;
          progress?:    number;
          created_at?:  string;
          updated_at?:  string;
        };
        Update: {
          title?:       string;
          description?: string | null;
          status?:      EpicStatus;
          owner_id?:    string | null;
          start_date?:  string | null;
          due_date?:    string | null;
          color?:       string | null;
          progress?:    number;
          updated_at?:  string;
        };
      };

      // ── 8. Labels ────────────────────────────────────────────────────────
      labels: {
        Row: {
          id:           string;
          workspace_id: string;
          project_id:   string | null;
          name:         string;
          color:        string;
          created_at:   string;
        };
        Insert: {
          id?:          string;
          workspace_id: string;
          project_id?:  string | null;
          name:         string;
          color?:       string;
          created_at?:  string;
        };
        Update: {
          name?:  string;
          color?: string;
        };
      };

      // ── 9. Tasks  (parent_task_id = subtask) ─────────────────────────────
      tasks: {
        Row: {
          id:                     string;
          workspace_id:           string;
          project_id:             string | null;
          sprint_id:              string | null;
          epic_id:                string | null;
          parent_task_id:         string | null;     // null = top-level task
          sequence_number:        number;
          title:                  string;
          description:            string | null;
          status:                 TaskStatus;
          priority:               TaskPriority;
          assignee_id:            string | null;
          reporter_id:            string;
          estimate_points:        number | null;
          time_estimate_minutes:  number | null;
          time_spent_minutes:     number;
          start_date:             string | null;
          due_date:               string | null;
          completed_at:           string | null;
          position:               number;
          metadata:               Json;
          created_at:             string;
          updated_at:             string;
        };
        Insert: {
          id?:                    string;
          workspace_id:           string;
          project_id?:            string | null;
          sprint_id?:             string | null;
          epic_id?:               string | null;
          parent_task_id?:        string | null;
          sequence_number?:       number;
          title:                  string;
          description?:           string | null;
          status?:                TaskStatus;
          priority?:              TaskPriority;
          assignee_id?:           string | null;
          reporter_id:            string;
          estimate_points?:       number | null;
          time_estimate_minutes?: number | null;
          time_spent_minutes?:    number;
          start_date?:            string | null;
          due_date?:              string | null;
          completed_at?:          string | null;
          position?:              number;
          metadata?:              Json;
          created_at?:            string;
          updated_at?:            string;
        };
        Update: {
          project_id?:            string | null;
          sprint_id?:             string | null;
          epic_id?:               string | null;
          parent_task_id?:        string | null;
          title?:                 string;
          description?:           string | null;
          status?:                TaskStatus;
          priority?:              TaskPriority;
          assignee_id?:           string | null;
          estimate_points?:       number | null;
          time_estimate_minutes?: number | null;
          time_spent_minutes?:    number;
          start_date?:            string | null;
          due_date?:              string | null;
          completed_at?:          string | null;
          position?:              number;
          metadata?:              Json;
          updated_at?:            string;
        };
      };

      // ── 10. Task Relations ───────────────────────────────────────────────
      task_relations: {
        Row: {
          id:               string;
          source_task_id:   string;
          target_task_id:   string;
          relation_type:    TaskRelationType;
          created_by:       string | null;
          created_at:       string;
        };
        Insert: {
          id?:              string;
          source_task_id:   string;
          target_task_id:   string;
          relation_type:    TaskRelationType;
          created_by?:      string | null;
          created_at?:      string;
        };
        Update: {
          relation_type?: TaskRelationType;
        };
      };

      // ── 11. Task Comments  (threaded) ────────────────────────────────────
      task_comments: {
        Row: {
          id:                string;
          task_id:           string;
          author_id:         string;
          content:           string;
          parent_comment_id: string | null;
          is_edited:         boolean;
          edited_at:         string | null;
          created_at:        string;
          updated_at:        string;
        };
        Insert: {
          id?:               string;
          task_id:           string;
          author_id:         string;
          content:           string;
          parent_comment_id?: string | null;
          is_edited?:        boolean;
          edited_at?:        string | null;
          created_at?:       string;
          updated_at?:       string;
        };
        Update: {
          content?:   string;
          is_edited?: boolean;
          edited_at?: string | null;
          updated_at?: string;
        };
      };

      // ── 12. Task Attachments ─────────────────────────────────────────────
      task_attachments: {
        Row: {
          id:              string;
          task_id:         string;
          uploaded_by:     string;
          name:            string;
          file_url:        string;
          file_size_bytes: number | null;
          mime_type:       string | null;
          created_at:      string;
        };
        Insert: {
          id?:              string;
          task_id:          string;
          uploaded_by:      string;
          name:             string;
          file_url:         string;
          file_size_bytes?: number | null;
          mime_type?:       string | null;
          created_at?:      string;
        };
        Update: {
          name?: string;
        };
      };

      // ── 13. Task Labels  (junction) ──────────────────────────────────────
      task_labels: {
        Row: {
          task_id:  string;
          label_id: string;
        };
        Insert: {
          task_id:  string;
          label_id: string;
        };
        Update: never;
      };

      // ── 14. Task Watchers ────────────────────────────────────────────────
      task_watchers: {
        Row: {
          task_id:    string;
          user_id:    string;
          created_at: string;
        };
        Insert: {
          task_id:    string;
          user_id:    string;
          created_at?: string;
        };
        Update: never;
      };

      // ── 15. Task Activities  (audit log — immutable) ─────────────────────
      task_activities: {
        Row: {
          id:         string;
          task_id:    string;
          actor_id:   string | null;
          action:     string;
          old_value:  Json | null;
          new_value:  Json | null;
          created_at: string;
        };
        Insert: {
          id?:        string;
          task_id:    string;
          actor_id?:  string | null;
          action:     string;
          old_value?: Json | null;
          new_value?: Json | null;
          created_at?: string;
        };
        Update: never; // audit log — no updates allowed
      };

      // ── 16. Custom Fields ────────────────────────────────────────────────
      custom_fields: {
        Row: {
          id:           string;
          workspace_id: string;
          project_id:   string | null;
          name:         string;
          field_type:   CustomFieldType;
          options:      Json;
          is_required:  boolean;
          position:     number;
          created_at:   string;
        };
        Insert: {
          id?:          string;
          workspace_id: string;
          project_id?:  string | null;
          name:         string;
          field_type:   CustomFieldType;
          options?:     Json;
          is_required?: boolean;
          position?:    number;
          created_at?:  string;
        };
        Update: {
          name?:        string;
          options?:     Json;
          is_required?: boolean;
          position?:    number;
        };
      };

      // ── 17. Custom Field Values ──────────────────────────────────────────
      custom_field_values: {
        Row: {
          id:              string;
          task_id:         string;
          custom_field_id: string;
          value:           Json | null;
          created_at:      string;
          updated_at:      string;
        };
        Insert: {
          id?:              string;
          task_id:          string;
          custom_field_id:  string;
          value?:           Json | null;
          created_at?:      string;
          updated_at?:      string;
        };
        Update: {
          value?:      Json | null;
          updated_at?: string;
        };
      };

      // ── 18. Pages ────────────────────────────────────────────────────────
      pages: {
        Row: {
          id:           string;
          workspace_id: string;
          project_id:   string | null;
          parent_id:    string | null;
          title:        string;
          content:      Json | null;
          icon:         string | null;
          cover_url:    string | null;
          author_id:    string;
          is_published: boolean;
          position:     number;
          created_at:   string;
          updated_at:   string;
        };
        Insert: {
          id?:          string;
          workspace_id: string;
          project_id?:  string | null;
          parent_id?:   string | null;
          title?:       string;
          content?:     Json | null;
          icon?:        string | null;
          cover_url?:   string | null;
          author_id:    string;
          is_published?: boolean;
          position?:    number;
          created_at?:  string;
          updated_at?:  string;
        };
        Update: {
          parent_id?:    string | null;
          title?:        string;
          content?:      Json | null;
          icon?:         string | null;
          cover_url?:    string | null;
          is_published?: boolean;
          position?:     number;
          updated_at?:   string;
        };
      };

      // ── 19. Notifications ────────────────────────────────────────────────
      notifications: {
        Row: {
          id:           string;
          recipient_id: string;
          workspace_id: string | null;
          type:         NotificationType;
          title:        string;
          body:         string | null;
          data:         Json;
          is_read:      boolean;
          read_at:      string | null;
          created_at:   string;
        };
        Insert: {
          id?:          string;
          recipient_id: string;
          workspace_id?: string | null;
          type:         NotificationType;
          title:        string;
          body?:        string | null;
          data?:        Json;
          is_read?:     boolean;
          read_at?:     string | null;
          created_at?:  string;
        };
        Update: {
          is_read?: boolean;
          read_at?: string | null;
        };
      };

    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: {
      workspace_role:     WorkspaceRole;
      invitation_status:  InvitationStatus;
      project_status:     ProjectStatus;
      project_visibility: ProjectVisibility;
      sprint_status:      SprintStatus;
      epic_status:        EpicStatus;
      task_status:        TaskStatus;
      task_priority:      TaskPriority;
      task_relation_type: TaskRelationType;
      custom_field_type:  CustomFieldType;
      notification_type:  NotificationType;
    };
  };
}

// ─── Convenience Row Types ────────────────────────────────────────────────────

export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];

export type Workspace           = Tables<"workspaces">;
export type WorkspaceMember     = Tables<"workspace_members">;
export type WorkspaceInvitation = Tables<"workspace_invitations">;
export type Project             = Tables<"projects">;
export type ProjectMember       = Tables<"project_members">;
export type Sprint              = Tables<"sprints">;
export type Epic                = Tables<"epics">;
export type Label               = Tables<"labels">;
export type Task                = Tables<"tasks">;
export type TaskRelation        = Tables<"task_relations">;
export type TaskComment         = Tables<"task_comments">;
export type TaskAttachment      = Tables<"task_attachments">;
export type TaskLabel           = Tables<"task_labels">;
export type TaskWatcher         = Tables<"task_watchers">;
export type TaskActivity        = Tables<"task_activities">;
export type CustomField         = Tables<"custom_fields">;
export type CustomFieldValue    = Tables<"custom_field_values">;
export type Page                = Tables<"pages">;
export type Notification        = Tables<"notifications">;

// ─── Composite Types (common query shapes) ────────────────────────────────────

/** Task with its subtasks pre-loaded */
export type TaskWithSubtasks = Task & {
  subtasks: Task[];
};

/** Task with all relational data for a detail view */
export type TaskDetail = Task & {
  subtasks:      Task[];
  relations:     TaskRelation[];
  comments:      TaskComment[];
  attachments:   TaskAttachment[];
  labels:        Label[];
  watchers:      string[];
  activities:    TaskActivity[];
  custom_values: CustomFieldValue[];
};
