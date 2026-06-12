/**
 * Supabase client barrel.
 *
 * Import rules:
 *   Browser / Client Components  → import { createClient } from "@/lib/supabase/client"
 *   Server Components / Route Handlers / Actions → import { createClient } from "@/lib/supabase/server"
 *   Admin bypass-RLS operations  → import { createAdminClient } from "@/lib/supabase/server"
 *   Types                        → import type { Task, Project, ... } from "@/lib/supabase/types"
 */

export { createClient as createBrowserClient } from "./client";
export {
  createClient as createServerSupabaseClient,
  createAdminClient,
} from "./server";

export type {
  Database,
  Json,
  Tables,
  // Enums
  WorkspaceRole,
  InvitationStatus,
  ProjectStatus,
  ProjectVisibility,
  SprintStatus,
  EpicStatus,
  TaskStatus,
  TaskPriority,
  TaskRelationType,
  CustomFieldType,
  NotificationType,
  // Row types
  Workspace,
  WorkspaceMember,
  WorkspaceInvitation,
  Project,
  ProjectMember,
  Sprint,
  Epic,
  Label,
  Task,
  TaskRelation,
  TaskComment,
  TaskAttachment,
  TaskLabel,
  TaskWatcher,
  TaskActivity,
  CustomField,
  CustomFieldValue,
  Page,
  Notification,
  // Composite types
  TaskWithSubtasks,
  TaskDetail,
} from "./types";
