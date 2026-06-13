-- =============================================================================
-- dynamic-interfaces — Database Schema
-- Paste this entire file into: Supabase Dashboard → SQL Editor → Run
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Extensions
-- ---------------------------------------------------------------------------

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm"; -- for text search on titles

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------

CREATE TYPE workspace_role       AS ENUM ('owner', 'admin', 'member', 'viewer', 'guest');
CREATE TYPE invitation_status    AS ENUM ('pending', 'accepted', 'declined', 'expired');
CREATE TYPE project_status       AS ENUM ('active', 'on_hold', 'completed', 'archived');
CREATE TYPE project_visibility   AS ENUM ('private', 'workspace', 'public');
CREATE TYPE sprint_status        AS ENUM ('planning', 'active', 'completed', 'cancelled');
CREATE TYPE epic_status          AS ENUM ('backlog', 'in_progress', 'completed', 'cancelled');
CREATE TYPE task_status          AS ENUM ('backlog', 'todo', 'in_progress', 'in_review', 'done', 'cancelled');
CREATE TYPE task_priority        AS ENUM ('urgent', 'high', 'medium', 'low', 'none');
CREATE TYPE task_relation_type   AS ENUM ('blocks', 'is_blocked_by', 'duplicates', 'is_duplicated_by', 'relates_to', 'cloned_from');
CREATE TYPE custom_field_type    AS ENUM ('text', 'number', 'date', 'checkbox', 'select', 'multi_select', 'url', 'email', 'phone', 'currency', 'rating');
CREATE TYPE notification_type    AS ENUM (
  'task_assigned', 'task_unassigned', 'task_comment', 'task_mentioned',
  'task_status_changed', 'task_due_soon', 'task_overdue',
  'sprint_started', 'sprint_completed',
  'workspace_invitation', 'workspace_role_changed'
);

-- ---------------------------------------------------------------------------
-- Utility: auto-update updated_at on every write
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ---------------------------------------------------------------------------
-- 1. Workspaces
-- ---------------------------------------------------------------------------

CREATE TABLE workspaces (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  name         TEXT        NOT NULL,
  slug         TEXT        NOT NULL UNIQUE,
  owner_id     UUID        NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  avatar_url   TEXT,
  description  TEXT,
  settings     JSONB       NOT NULL DEFAULT '{}',
  plan         TEXT        NOT NULL DEFAULT 'free', -- 'free' | 'pro' | 'enterprise'
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER workspaces_updated_at
  BEFORE UPDATE ON workspaces
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE INDEX idx_workspaces_owner   ON workspaces(owner_id);
CREATE INDEX idx_workspaces_slug    ON workspaces(slug);

-- ---------------------------------------------------------------------------
-- 2. Workspace Members
-- ---------------------------------------------------------------------------

CREATE TABLE workspace_members (
  id            UUID             PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id  UUID             NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id       UUID             NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role          workspace_role   NOT NULL DEFAULT 'member',
  display_name  TEXT,
  avatar_url    TEXT,
  joined_at     TIMESTAMPTZ      NOT NULL DEFAULT NOW(),
  UNIQUE (workspace_id, user_id)
);

CREATE INDEX idx_workspace_members_workspace ON workspace_members(workspace_id);
CREATE INDEX idx_workspace_members_user      ON workspace_members(user_id);

-- ---------------------------------------------------------------------------
-- 3. Workspace Invitations
-- ---------------------------------------------------------------------------

CREATE TABLE workspace_invitations (
  id            UUID               PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id  UUID               NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  email         TEXT               NOT NULL,
  role          workspace_role     NOT NULL DEFAULT 'member',
  invited_by    UUID               REFERENCES auth.users(id) ON DELETE SET NULL,
  status        invitation_status  NOT NULL DEFAULT 'pending',
  token         TEXT               NOT NULL UNIQUE DEFAULT gen_random_uuid()::TEXT,
  expires_at    TIMESTAMPTZ        NOT NULL DEFAULT NOW() + INTERVAL '7 days',
  created_at    TIMESTAMPTZ        NOT NULL DEFAULT NOW(),
  UNIQUE (workspace_id, email)
);

CREATE INDEX idx_invitations_workspace ON workspace_invitations(workspace_id);
CREATE INDEX idx_invitations_email     ON workspace_invitations(email);
CREATE INDEX idx_invitations_token     ON workspace_invitations(token);

-- ---------------------------------------------------------------------------
-- 4. Projects
-- ---------------------------------------------------------------------------

CREATE TABLE projects (
  id           UUID               PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID               NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  name         TEXT               NOT NULL,
  description  TEXT,
  status       project_status     NOT NULL DEFAULT 'active',
  visibility   project_visibility NOT NULL DEFAULT 'workspace',
  owner_id     UUID               REFERENCES auth.users(id) ON DELETE SET NULL,
  icon         TEXT,
  color        TEXT               DEFAULT '#3B82F6',
  identifier   TEXT               NOT NULL, -- e.g. "ENG", "MKT" — used in task IDs
  settings     JSONB              NOT NULL DEFAULT '{}',
  created_at   TIMESTAMPTZ        NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ        NOT NULL DEFAULT NOW(),
  UNIQUE (workspace_id, identifier)
);

CREATE TRIGGER projects_updated_at
  BEFORE UPDATE ON projects
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE INDEX idx_projects_workspace ON projects(workspace_id);
CREATE INDEX idx_projects_owner     ON projects(owner_id);
CREATE INDEX idx_projects_status    ON projects(status);

-- ---------------------------------------------------------------------------
-- 5. Project Members
-- ---------------------------------------------------------------------------

CREATE TABLE project_members (
  id          UUID           PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id  UUID           NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  user_id     UUID           NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role        workspace_role NOT NULL DEFAULT 'member',
  joined_at   TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
  UNIQUE (project_id, user_id)
);

CREATE INDEX idx_project_members_project ON project_members(project_id);
CREATE INDEX idx_project_members_user    ON project_members(user_id);

-- ---------------------------------------------------------------------------
-- 6. Sprints
-- ---------------------------------------------------------------------------

CREATE TABLE sprints (
  id           UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID          NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  project_id   UUID          REFERENCES projects(id) ON DELETE SET NULL,
  name         TEXT          NOT NULL,
  goal         TEXT,
  start_date   DATE          NOT NULL,
  end_date     DATE          NOT NULL,
  status       sprint_status NOT NULL DEFAULT 'planning',
  created_by   UUID          REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at   TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  CHECK (end_date >= start_date)
);

CREATE TRIGGER sprints_updated_at
  BEFORE UPDATE ON sprints
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE INDEX idx_sprints_workspace ON sprints(workspace_id);
CREATE INDEX idx_sprints_project   ON sprints(project_id);
CREATE INDEX idx_sprints_status    ON sprints(status);
CREATE INDEX idx_sprints_dates     ON sprints(start_date, end_date);

-- ---------------------------------------------------------------------------
-- 7. Epics
-- ---------------------------------------------------------------------------

CREATE TABLE epics (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID        NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  project_id   UUID        NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  title        TEXT        NOT NULL,
  description  TEXT,
  status       epic_status NOT NULL DEFAULT 'backlog',
  owner_id     UUID        REFERENCES auth.users(id) ON DELETE SET NULL,
  start_date   DATE,
  due_date     DATE,
  color        TEXT        DEFAULT '#8B5CF6',
  -- progress is computed from child tasks but cached here for performance
  progress     INTEGER     DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER epics_updated_at
  BEFORE UPDATE ON epics
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE INDEX idx_epics_workspace ON epics(workspace_id);
CREATE INDEX idx_epics_project   ON epics(project_id);
CREATE INDEX idx_epics_owner     ON epics(owner_id);
CREATE INDEX idx_epics_status    ON epics(status);

-- ---------------------------------------------------------------------------
-- 8. Labels
-- ---------------------------------------------------------------------------

CREATE TABLE labels (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID        NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  project_id   UUID        REFERENCES projects(id) ON DELETE CASCADE, -- NULL = workspace-level
  name         TEXT        NOT NULL,
  color        TEXT        NOT NULL DEFAULT '#6B7280',
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (workspace_id, project_id, name)
);

CREATE INDEX idx_labels_workspace ON labels(workspace_id);
CREATE INDEX idx_labels_project   ON labels(project_id);

-- ---------------------------------------------------------------------------
-- 9. Tasks  (includes subtasks via parent_task_id)
-- ---------------------------------------------------------------------------

-- Per-workspace task sequence counter
CREATE SEQUENCE IF NOT EXISTS task_sequence_seq;

CREATE TABLE tasks (
  id                    UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id          UUID          NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  project_id            UUID          REFERENCES projects(id) ON DELETE SET NULL,
  sprint_id             UUID          REFERENCES sprints(id) ON DELETE SET NULL,
  epic_id               UUID          REFERENCES epics(id) ON DELETE SET NULL,
  parent_task_id        UUID          REFERENCES tasks(id) ON DELETE CASCADE,  -- subtask relation

  -- Human-readable identifier e.g. "ENG-42"
  sequence_number       BIGINT        NOT NULL DEFAULT nextval('task_sequence_seq'),

  title                 TEXT          NOT NULL,
  description           TEXT,
  status                task_status   NOT NULL DEFAULT 'backlog',
  priority              task_priority NOT NULL DEFAULT 'none',

  assignee_id           UUID          REFERENCES auth.users(id) ON DELETE SET NULL,
  reporter_id           UUID          NOT NULL REFERENCES auth.users(id) ON DELETE SET NULL,

  estimate_points       NUMERIC(5,1),              -- story points
  time_estimate_minutes INTEGER,                    -- planned time
  time_spent_minutes    INTEGER       DEFAULT 0,    -- logged time

  start_date            DATE,
  due_date              DATE,
  completed_at          TIMESTAMPTZ,

  position              INTEGER       DEFAULT 0,    -- order within a status column

  metadata              JSONB         DEFAULT '{}', -- escape hatch for extra data

  created_at            TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TRIGGER tasks_updated_at
  BEFORE UPDATE ON tasks
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Core query indexes
CREATE INDEX idx_tasks_workspace    ON tasks(workspace_id);
CREATE INDEX idx_tasks_project      ON tasks(project_id);
CREATE INDEX idx_tasks_sprint       ON tasks(sprint_id);
CREATE INDEX idx_tasks_epic         ON tasks(epic_id);
CREATE INDEX idx_tasks_parent       ON tasks(parent_task_id);   -- subtask lookups
CREATE INDEX idx_tasks_assignee     ON tasks(assignee_id);
CREATE INDEX idx_tasks_reporter     ON tasks(reporter_id);
CREATE INDEX idx_tasks_status       ON tasks(status);
CREATE INDEX idx_tasks_priority     ON tasks(priority);
CREATE INDEX idx_tasks_due_date     ON tasks(due_date);
CREATE INDEX idx_tasks_sequence     ON tasks(workspace_id, sequence_number);
CREATE INDEX idx_tasks_position     ON tasks(project_id, status, position);
-- Full-text search
CREATE INDEX idx_tasks_title_trgm   ON tasks USING GIN (title gin_trgm_ops);

-- ---------------------------------------------------------------------------
-- 10. Task Relations  (blocks, duplicates, relates_to, etc.)
-- ---------------------------------------------------------------------------

CREATE TABLE task_relations (
  id               UUID                PRIMARY KEY DEFAULT gen_random_uuid(),
  source_task_id   UUID                NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  target_task_id   UUID                NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  relation_type    task_relation_type  NOT NULL,
  created_by       UUID                REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at       TIMESTAMPTZ         NOT NULL DEFAULT NOW(),
  UNIQUE (source_task_id, target_task_id, relation_type),
  CHECK (source_task_id <> target_task_id)
);

CREATE INDEX idx_task_relations_source ON task_relations(source_task_id);
CREATE INDEX idx_task_relations_target ON task_relations(target_task_id);

-- ---------------------------------------------------------------------------
-- 11. Task Comments  (threaded via parent_comment_id)
-- ---------------------------------------------------------------------------

CREATE TABLE task_comments (
  id                UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id           UUID        NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  author_id         UUID        NOT NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  content           TEXT        NOT NULL,
  parent_comment_id UUID        REFERENCES task_comments(id) ON DELETE CASCADE,
  is_edited         BOOLEAN     NOT NULL DEFAULT FALSE,
  edited_at         TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER task_comments_updated_at
  BEFORE UPDATE ON task_comments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE INDEX idx_task_comments_task   ON task_comments(task_id);
CREATE INDEX idx_task_comments_author ON task_comments(author_id);
CREATE INDEX idx_task_comments_parent ON task_comments(parent_comment_id);

-- ---------------------------------------------------------------------------
-- 12. Task Attachments
-- ---------------------------------------------------------------------------

CREATE TABLE task_attachments (
  id               UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id          UUID        NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  uploaded_by      UUID        NOT NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  name             TEXT        NOT NULL,
  file_url         TEXT        NOT NULL,
  file_size_bytes  BIGINT,
  mime_type        TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_task_attachments_task ON task_attachments(task_id);

-- ---------------------------------------------------------------------------
-- 13. Task Labels  (junction)
-- ---------------------------------------------------------------------------

CREATE TABLE task_labels (
  task_id    UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  label_id   UUID NOT NULL REFERENCES labels(id) ON DELETE CASCADE,
  PRIMARY KEY (task_id, label_id)
);

CREATE INDEX idx_task_labels_label ON task_labels(label_id);

-- ---------------------------------------------------------------------------
-- 14. Task Watchers
-- ---------------------------------------------------------------------------

CREATE TABLE task_watchers (
  task_id    UUID        NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  user_id    UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (task_id, user_id)
);

CREATE INDEX idx_task_watchers_user ON task_watchers(user_id);

-- ---------------------------------------------------------------------------
-- 15. Task Activities  (immutable audit log)
-- ---------------------------------------------------------------------------

CREATE TABLE task_activities (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id     UUID        NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  actor_id    UUID        REFERENCES auth.users(id) ON DELETE SET NULL,
  action      TEXT        NOT NULL,  -- 'status_changed' | 'assigned' | 'priority_changed' | ...
  old_value   JSONB,
  new_value   JSONB,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_task_activities_task      ON task_activities(task_id);
CREATE INDEX idx_task_activities_actor     ON task_activities(actor_id);
CREATE INDEX idx_task_activities_created   ON task_activities(created_at DESC);

-- ---------------------------------------------------------------------------
-- 16. Custom Fields
-- ---------------------------------------------------------------------------

CREATE TABLE custom_fields (
  id           UUID              PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID              NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  project_id   UUID              REFERENCES projects(id) ON DELETE CASCADE, -- NULL = workspace-level
  name         TEXT              NOT NULL,
  field_type   custom_field_type NOT NULL,
  options      JSONB             DEFAULT '[]', -- for select / multi_select
  is_required  BOOLEAN           NOT NULL DEFAULT FALSE,
  position     INTEGER           DEFAULT 0,
  created_at   TIMESTAMPTZ       NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_custom_fields_workspace ON custom_fields(workspace_id);
CREATE INDEX idx_custom_fields_project   ON custom_fields(project_id);

-- ---------------------------------------------------------------------------
-- 17. Custom Field Values
-- ---------------------------------------------------------------------------

CREATE TABLE custom_field_values (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id         UUID        NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  custom_field_id UUID        NOT NULL REFERENCES custom_fields(id) ON DELETE CASCADE,
  value           JSONB,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (task_id, custom_field_id)
);

CREATE TRIGGER custom_field_values_updated_at
  BEFORE UPDATE ON custom_field_values
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE INDEX idx_custom_field_values_task  ON custom_field_values(task_id);
CREATE INDEX idx_custom_field_values_field ON custom_field_values(custom_field_id);

-- ---------------------------------------------------------------------------
-- 18. Pages  (wiki / documents — nestable)
-- ---------------------------------------------------------------------------

CREATE TABLE pages (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID        NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  project_id   UUID        REFERENCES projects(id) ON DELETE CASCADE,
  parent_id    UUID        REFERENCES pages(id) ON DELETE SET NULL,
  title        TEXT        NOT NULL DEFAULT 'Untitled',
  content      JSONB,       -- rich text as TipTap / ProseMirror JSON
  icon         TEXT,
  cover_url    TEXT,
  author_id    UUID        NOT NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  is_published BOOLEAN     NOT NULL DEFAULT FALSE,
  position     INTEGER     DEFAULT 0,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER pages_updated_at
  BEFORE UPDATE ON pages
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE INDEX idx_pages_workspace ON pages(workspace_id);
CREATE INDEX idx_pages_project   ON pages(project_id);
CREATE INDEX idx_pages_parent    ON pages(parent_id);
CREATE INDEX idx_pages_author    ON pages(author_id);
-- Full-text search on page titles
CREATE INDEX idx_pages_title_trgm ON pages USING GIN (title gin_trgm_ops);

-- ---------------------------------------------------------------------------
-- 19. Notifications
-- ---------------------------------------------------------------------------

CREATE TABLE notifications (
  id            UUID              PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_id  UUID              NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  workspace_id  UUID              REFERENCES workspaces(id) ON DELETE CASCADE,
  type          notification_type NOT NULL,
  title         TEXT              NOT NULL,
  body          TEXT,
  data          JSONB             DEFAULT '{}', -- e.g. { task_id, comment_id }
  is_read       BOOLEAN           NOT NULL DEFAULT FALSE,
  read_at       TIMESTAMPTZ,
  created_at    TIMESTAMPTZ       NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notifications_recipient        ON notifications(recipient_id);
CREATE INDEX idx_notifications_workspace        ON notifications(workspace_id);
CREATE INDEX idx_notifications_unread           ON notifications(recipient_id, is_read) WHERE is_read = FALSE;
CREATE INDEX idx_notifications_created          ON notifications(created_at DESC);

-- =============================================================================
-- Row Level Security
-- Enable RLS on every table. Policies are intentionally permissive for now —
-- tighten per-table once your auth flows are confirmed.
-- =============================================================================

ALTER TABLE workspaces          ENABLE ROW LEVEL SECURITY;
ALTER TABLE workspace_members   ENABLE ROW LEVEL SECURITY;
ALTER TABLE workspace_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects            ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_members     ENABLE ROW LEVEL SECURITY;
ALTER TABLE sprints             ENABLE ROW LEVEL SECURITY;
ALTER TABLE epics               ENABLE ROW LEVEL SECURITY;
ALTER TABLE labels              ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks               ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_relations      ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_comments       ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_attachments    ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_labels         ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_watchers       ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_activities     ENABLE ROW LEVEL SECURITY;
ALTER TABLE custom_fields       ENABLE ROW LEVEL SECURITY;
ALTER TABLE custom_field_values ENABLE ROW LEVEL SECURITY;
ALTER TABLE pages               ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications       ENABLE ROW LEVEL SECURITY;

-- ── Workspace: members can read their own workspaces ──────────────────────────
CREATE POLICY "workspace_member_read" ON workspaces
  FOR SELECT USING (
    auth.uid() = owner_id OR
    auth.uid() IN (
      SELECT user_id FROM workspace_members WHERE workspace_id = workspaces.id
    )
  );

CREATE POLICY "workspace_owner_all" ON workspaces
  FOR ALL USING (auth.uid() = owner_id);

-- ── Workspace Members ─────────────────────────────────────────────────────────
CREATE POLICY "workspace_members_read" ON workspace_members
  FOR SELECT USING (
    auth.uid() IN (
      SELECT user_id FROM workspace_members wm WHERE wm.workspace_id = workspace_members.workspace_id
    )
  );

-- ── Workspace Invitations ─────────────────────────────────────────────────────
CREATE POLICY "invitations_workspace_member_read" ON workspace_invitations
  FOR SELECT USING (
    auth.uid() IN (
      SELECT user_id FROM workspace_members WHERE workspace_id = workspace_invitations.workspace_id
    )
  );

CREATE POLICY "invitations_admin_write" ON workspace_invitations
  FOR ALL USING (
    auth.uid() IN (
      SELECT user_id FROM workspace_members
      WHERE workspace_id = workspace_invitations.workspace_id
        AND role IN ('owner', 'admin')
    )
  );

-- ── Projects ──────────────────────────────────────────────────────────────────
CREATE POLICY "projects_workspace_member_read" ON projects
  FOR SELECT USING (
    auth.uid() IN (
      SELECT user_id FROM workspace_members WHERE workspace_id = projects.workspace_id
    )
  );

CREATE POLICY "projects_workspace_member_write" ON projects
  FOR ALL USING (
    auth.uid() IN (
      SELECT user_id FROM workspace_members WHERE workspace_id = projects.workspace_id
    )
  );

-- ── Project Members ───────────────────────────────────────────────────────────
CREATE POLICY "project_members_read" ON project_members
  FOR SELECT USING (
    auth.uid() IN (
      SELECT wm.user_id FROM workspace_members wm
      JOIN projects p ON p.id = project_members.project_id
      WHERE wm.workspace_id = p.workspace_id
    )
  );

CREATE POLICY "project_members_admin_write" ON project_members
  FOR ALL USING (
    auth.uid() IN (
      SELECT wm.user_id FROM workspace_members wm
      JOIN projects p ON p.id = project_members.project_id
      WHERE wm.workspace_id = p.workspace_id AND wm.role IN ('owner', 'admin')
    )
  );

-- ── Sprints ───────────────────────────────────────────────────────────────────
CREATE POLICY "sprints_workspace_member_read" ON sprints
  FOR SELECT USING (
    auth.uid() IN (
      SELECT user_id FROM workspace_members WHERE workspace_id = sprints.workspace_id
    )
  );

CREATE POLICY "sprints_workspace_member_write" ON sprints
  FOR ALL USING (
    auth.uid() IN (
      SELECT user_id FROM workspace_members WHERE workspace_id = sprints.workspace_id
    )
  );

-- ── Epics ─────────────────────────────────────────────────────────────────────
CREATE POLICY "epics_workspace_member_read" ON epics
  FOR SELECT USING (
    auth.uid() IN (
      SELECT user_id FROM workspace_members WHERE workspace_id = epics.workspace_id
    )
  );

CREATE POLICY "epics_workspace_member_write" ON epics
  FOR ALL USING (
    auth.uid() IN (
      SELECT user_id FROM workspace_members WHERE workspace_id = epics.workspace_id
    )
  );

-- ── Labels ────────────────────────────────────────────────────────────────────
CREATE POLICY "labels_workspace_member_read" ON labels
  FOR SELECT USING (
    auth.uid() IN (
      SELECT user_id FROM workspace_members WHERE workspace_id = labels.workspace_id
    )
  );

CREATE POLICY "labels_workspace_member_write" ON labels
  FOR ALL USING (
    auth.uid() IN (
      SELECT user_id FROM workspace_members WHERE workspace_id = labels.workspace_id
    )
  );

-- ── Tasks ─────────────────────────────────────────────────────────────────────
CREATE POLICY "tasks_workspace_member_read" ON tasks
  FOR SELECT USING (
    auth.uid() IN (
      SELECT user_id FROM workspace_members WHERE workspace_id = tasks.workspace_id
    )
  );

CREATE POLICY "tasks_workspace_member_write" ON tasks
  FOR ALL USING (
    auth.uid() IN (
      SELECT user_id FROM workspace_members WHERE workspace_id = tasks.workspace_id
    )
  );

-- ── Task Relations ────────────────────────────────────────────────────────────
CREATE POLICY "task_relations_workspace_member_read" ON task_relations
  FOR SELECT USING (
    auth.uid() IN (
      SELECT wm.user_id FROM workspace_members wm
      JOIN tasks t ON t.id = task_relations.source_task_id
      WHERE wm.workspace_id = t.workspace_id
    )
  );

CREATE POLICY "task_relations_workspace_member_write" ON task_relations
  FOR ALL USING (
    auth.uid() IN (
      SELECT wm.user_id FROM workspace_members wm
      JOIN tasks t ON t.id = task_relations.source_task_id
      WHERE wm.workspace_id = t.workspace_id
    )
  );

-- ── Task Comments ─────────────────────────────────────────────────────────────
CREATE POLICY "task_comments_workspace_member_read" ON task_comments
  FOR SELECT USING (
    auth.uid() IN (
      SELECT wm.user_id FROM workspace_members wm
      JOIN tasks t ON t.id = task_comments.task_id
      WHERE wm.workspace_id = t.workspace_id
    )
  );

CREATE POLICY "task_comments_workspace_member_insert" ON task_comments
  FOR INSERT WITH CHECK (
    auth.uid() IN (
      SELECT wm.user_id FROM workspace_members wm
      JOIN tasks t ON t.id = task_comments.task_id
      WHERE wm.workspace_id = t.workspace_id
    )
  );

CREATE POLICY "task_comments_author_update" ON task_comments
  FOR UPDATE USING (auth.uid() = author_id);

CREATE POLICY "task_comments_author_delete" ON task_comments
  FOR DELETE USING (auth.uid() = author_id);

-- ── Task Attachments ──────────────────────────────────────────────────────────
CREATE POLICY "task_attachments_workspace_member_read" ON task_attachments
  FOR SELECT USING (
    auth.uid() IN (
      SELECT wm.user_id FROM workspace_members wm
      JOIN tasks t ON t.id = task_attachments.task_id
      WHERE wm.workspace_id = t.workspace_id
    )
  );

CREATE POLICY "task_attachments_workspace_member_insert" ON task_attachments
  FOR INSERT WITH CHECK (
    auth.uid() IN (
      SELECT wm.user_id FROM workspace_members wm
      JOIN tasks t ON t.id = task_attachments.task_id
      WHERE wm.workspace_id = t.workspace_id
    )
  );

CREATE POLICY "task_attachments_uploader_delete" ON task_attachments
  FOR DELETE USING (auth.uid() = uploaded_by);

-- ── Task Labels ───────────────────────────────────────────────────────────────
CREATE POLICY "task_labels_workspace_member_read" ON task_labels
  FOR SELECT USING (
    auth.uid() IN (
      SELECT wm.user_id FROM workspace_members wm
      JOIN tasks t ON t.id = task_labels.task_id
      WHERE wm.workspace_id = t.workspace_id
    )
  );

CREATE POLICY "task_labels_workspace_member_write" ON task_labels
  FOR ALL USING (
    auth.uid() IN (
      SELECT wm.user_id FROM workspace_members wm
      JOIN tasks t ON t.id = task_labels.task_id
      WHERE wm.workspace_id = t.workspace_id
    )
  );

-- ── Task Watchers ─────────────────────────────────────────────────────────────
CREATE POLICY "task_watchers_workspace_member_read" ON task_watchers
  FOR SELECT USING (
    auth.uid() IN (
      SELECT wm.user_id FROM workspace_members wm
      JOIN tasks t ON t.id = task_watchers.task_id
      WHERE wm.workspace_id = t.workspace_id
    )
  );

CREATE POLICY "task_watchers_self_write" ON task_watchers
  FOR ALL USING (auth.uid() = user_id);

-- ── Task Activities (read-only for members; writes via admin client only) ─────
CREATE POLICY "task_activities_workspace_member_read" ON task_activities
  FOR SELECT USING (
    auth.uid() IN (
      SELECT wm.user_id FROM workspace_members wm
      JOIN tasks t ON t.id = task_activities.task_id
      WHERE wm.workspace_id = t.workspace_id
    )
  );

-- ── Custom Fields ─────────────────────────────────────────────────────────────
CREATE POLICY "custom_fields_workspace_member_read" ON custom_fields
  FOR SELECT USING (
    auth.uid() IN (
      SELECT user_id FROM workspace_members WHERE workspace_id = custom_fields.workspace_id
    )
  );

CREATE POLICY "custom_fields_admin_write" ON custom_fields
  FOR ALL USING (
    auth.uid() IN (
      SELECT user_id FROM workspace_members
      WHERE workspace_id = custom_fields.workspace_id AND role IN ('owner', 'admin')
    )
  );

-- ── Custom Field Values ───────────────────────────────────────────────────────
CREATE POLICY "custom_field_values_workspace_member_read" ON custom_field_values
  FOR SELECT USING (
    auth.uid() IN (
      SELECT wm.user_id FROM workspace_members wm
      JOIN tasks t ON t.id = custom_field_values.task_id
      WHERE wm.workspace_id = t.workspace_id
    )
  );

CREATE POLICY "custom_field_values_workspace_member_write" ON custom_field_values
  FOR ALL USING (
    auth.uid() IN (
      SELECT wm.user_id FROM workspace_members wm
      JOIN tasks t ON t.id = custom_field_values.task_id
      WHERE wm.workspace_id = t.workspace_id
    )
  );

-- ── Pages ─────────────────────────────────────────────────────────────────────
CREATE POLICY "pages_workspace_member_read" ON pages
  FOR SELECT USING (
    auth.uid() IN (
      SELECT user_id FROM workspace_members WHERE workspace_id = pages.workspace_id
    )
  );

CREATE POLICY "pages_workspace_member_write" ON pages
  FOR ALL USING (
    auth.uid() IN (
      SELECT user_id FROM workspace_members WHERE workspace_id = pages.workspace_id
    )
  );

-- ── Notifications ─────────────────────────────────────────────────────────────
CREATE POLICY "notifications_owner" ON notifications
  FOR ALL USING (auth.uid() = recipient_id);

-- =============================================================================
-- Done. 19 tables with full RLS coverage.
-- workspaces, workspace_members, workspace_invitations,
-- projects, project_members,
-- sprints, epics, labels,
-- tasks, task_relations, task_comments, task_attachments,
-- task_labels, task_watchers, task_activities,
-- custom_fields, custom_field_values,
-- pages, notifications
-- =============================================================================

-- =============================================================================
-- MCP Integrations — OAuth token storage for Figma, ClickUp, Zeplin
-- Added: June 13, 2026
-- =============================================================================

CREATE TABLE IF NOT EXISTS mcp_integrations (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       TEXT NOT NULL,  -- user identifier (auth.users.id or "demo-user")
  provider      TEXT NOT NULL,  -- 'figma' | 'clickup' | 'zeplin'
  access_token  TEXT NOT NULL,
  refresh_token TEXT,
  expires_at    TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, provider)
);

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION update_mcp_integrations_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_mcp_integrations_updated_at
  BEFORE UPDATE ON mcp_integrations
  FOR EACH ROW EXECUTE FUNCTION update_mcp_integrations_updated_at();

-- RLS: demo mode — all users can read/write their own row
ALTER TABLE mcp_integrations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "mcp_integrations_user_access"
  ON mcp_integrations
  FOR ALL
  USING (user_id = COALESCE(auth.uid()::TEXT, 'demo-user'))
  WITH CHECK (user_id = COALESCE(auth.uid()::TEXT, 'demo-user'));

-- Service role bypass (for admin client in route handlers)
CREATE POLICY "mcp_integrations_service_role"
  ON mcp_integrations
  FOR ALL
  USING (auth.role() = 'service_role');

-- =============================================================================
-- Run this SQL in Supabase Dashboard → SQL Editor to apply the mcp_integrations table.
-- The previous 19 tables remain unchanged.
-- =============================================================================


