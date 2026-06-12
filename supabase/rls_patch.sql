-- ── workspace_invitations ─────────────────────────────────────────────────────
CREATE POLICY "invitations_workspace_member_read" ON workspace_invitations
  FOR SELECT USING (
    auth.uid() IN (
      SELECT user_id FROM workspace_members
      WHERE workspace_id = workspace_invitations.workspace_id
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

-- ── projects ──────────────────────────────────────────────────────────────────
CREATE POLICY "projects_workspace_member_read" ON projects
  FOR SELECT USING (
    auth.uid() IN (
      SELECT user_id FROM workspace_members
      WHERE workspace_id = projects.workspace_id
    )
  );

CREATE POLICY "projects_workspace_member_write" ON projects
  FOR ALL USING (
    auth.uid() IN (
      SELECT user_id FROM workspace_members
      WHERE workspace_id = projects.workspace_id
    )
  );

-- ── project_members ───────────────────────────────────────────────────────────
CREATE POLICY "project_members_read" ON project_members
  FOR SELECT USING (
    auth.uid() IN (
      SELECT wm.user_id FROM workspace_members wm
      JOIN projects p ON p.id = project_members.project_id
      WHERE wm.workspace_id = p.workspace_id
    )
  );

CREATE POLICY "project_members_write" ON project_members
  FOR ALL USING (
    auth.uid() IN (
      SELECT wm.user_id FROM workspace_members wm
      JOIN projects p ON p.id = project_members.project_id
      WHERE wm.workspace_id = p.workspace_id
        AND wm.role IN ('owner', 'admin')
    )
  );

-- ── sprints ───────────────────────────────────────────────────────────────────
CREATE POLICY "sprints_workspace_member_read" ON sprints
  FOR SELECT USING (
    auth.uid() IN (
      SELECT user_id FROM workspace_members
      WHERE workspace_id = sprints.workspace_id
    )
  );

CREATE POLICY "sprints_workspace_member_write" ON sprints
  FOR ALL USING (
    auth.uid() IN (
      SELECT user_id FROM workspace_members
      WHERE workspace_id = sprints.workspace_id
    )
  );

-- ── epics ─────────────────────────────────────────────────────────────────────
CREATE POLICY "epics_workspace_member_read" ON epics
  FOR SELECT USING (
    auth.uid() IN (
      SELECT user_id FROM workspace_members
      WHERE workspace_id = epics.workspace_id
    )
  );

CREATE POLICY "epics_workspace_member_write" ON epics
  FOR ALL USING (
    auth.uid() IN (
      SELECT user_id FROM workspace_members
      WHERE workspace_id = epics.workspace_id
    )
  );

-- ── labels ────────────────────────────────────────────────────────────────────
CREATE POLICY "labels_workspace_member_read" ON labels
  FOR SELECT USING (
    auth.uid() IN (
      SELECT user_id FROM workspace_members
      WHERE workspace_id = labels.workspace_id
    )
  );

CREATE POLICY "labels_workspace_member_write" ON labels
  FOR ALL USING (
    auth.uid() IN (
      SELECT user_id FROM workspace_members
      WHERE workspace_id = labels.workspace_id
    )
  );

-- ── task_relations ────────────────────────────────────────────────────────────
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

-- ── task_comments ─────────────────────────────────────────────────────────────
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

-- Only the author can update or delete their comments
CREATE POLICY "task_comments_author_update" ON task_comments
  FOR UPDATE USING (auth.uid() = author_id);

CREATE POLICY "task_comments_author_delete" ON task_comments
  FOR DELETE USING (auth.uid() = author_id);

-- ── task_attachments ──────────────────────────────────────────────────────────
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

-- ── task_labels ───────────────────────────────────────────────────────────────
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

-- ── task_watchers ─────────────────────────────────────────────────────────────
CREATE POLICY "task_watchers_workspace_member_read" ON task_watchers
  FOR SELECT USING (
    auth.uid() IN (
      SELECT wm.user_id FROM workspace_members wm
      JOIN tasks t ON t.id = task_watchers.task_id
      WHERE wm.workspace_id = t.workspace_id
    )
  );

-- Users manage their own watch subscriptions
CREATE POLICY "task_watchers_self_write" ON task_watchers
  FOR ALL USING (auth.uid() = user_id);

-- ── task_activities ───────────────────────────────────────────────────────────
-- Read-only for workspace members; writes happen server-side via admin client
CREATE POLICY "task_activities_workspace_member_read" ON task_activities
  FOR SELECT USING (
    auth.uid() IN (
      SELECT wm.user_id FROM workspace_members wm
      JOIN tasks t ON t.id = task_activities.task_id
      WHERE wm.workspace_id = t.workspace_id
    )
  );

-- ── custom_fields ─────────────────────────────────────────────────────────────
CREATE POLICY "custom_fields_workspace_member_read" ON custom_fields
  FOR SELECT USING (
    auth.uid() IN (
      SELECT user_id FROM workspace_members
      WHERE workspace_id = custom_fields.workspace_id
    )
  );

CREATE POLICY "custom_fields_admin_write" ON custom_fields
  FOR ALL USING (
    auth.uid() IN (
      SELECT user_id FROM workspace_members
      WHERE workspace_id = custom_fields.workspace_id
        AND role IN ('owner', 'admin')
    )
  );

-- ── custom_field_values ───────────────────────────────────────────────────────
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

-- ── pages ─────────────────────────────────────────────────────────────────────
CREATE POLICY "pages_workspace_member_read" ON pages
  FOR SELECT USING (
    auth.uid() IN (
      SELECT user_id FROM workspace_members
      WHERE workspace_id = pages.workspace_id
    )
  );

CREATE POLICY "pages_workspace_member_write" ON pages
  FOR ALL USING (
    auth.uid() IN (
      SELECT user_id FROM workspace_members
      WHERE workspace_id = pages.workspace_id
    )
  );
