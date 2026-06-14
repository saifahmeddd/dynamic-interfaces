-- 1. SECURITY DEFINER helper to check if a user is a member of a workspace without causing RLS recursion.
-- SECURITY DEFINER functions run with the privileges of the creator (bypass RLS internally).
CREATE OR REPLACE FUNCTION public.is_member_of_workspace(w_id uuid, u_id uuid)
RETURNS boolean
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM workspace_members 
    WHERE workspace_id = w_id AND user_id = u_id
  );
END;
$$ LANGUAGE plpgsql;

-- 2. SECURITY DEFINER helper to check if a user is an owner or admin of a workspace.
CREATE OR REPLACE FUNCTION public.is_workspace_admin(w_id uuid, u_id uuid)
RETURNS boolean
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM workspace_members 
    WHERE workspace_id = w_id 
      AND user_id = u_id 
      AND role IN ('owner', 'admin')
  );
END;
$$ LANGUAGE plpgsql;

-- 3. Drop existing recursive SELECT policy on workspace_members
DROP POLICY IF EXISTS "workspace_members_read" ON workspace_members;
DROP POLICY IF EXISTS "workspace_members_insert" ON workspace_members;
DROP POLICY IF EXISTS "workspace_members_update" ON workspace_members;
DROP POLICY IF EXISTS "workspace_members_delete" ON workspace_members;

-- 4. Create new SELECT policy using the non-recursive SECURITY DEFINER helper.
-- Option A: Secure policy (Recommended)
CREATE POLICY "workspace_members_read" ON workspace_members
  FOR SELECT USING (
    public.is_member_of_workspace(workspace_id, auth.uid())
  );

-- Option B (Alternative): Simple policy allowing any authenticated user to view membership rows
-- If Option A causes any unexpected permission errors under your specific database configuration,
-- you can uncomment the policy below and use it instead:
-- CREATE POLICY "workspace_members_read" ON workspace_members
--   FOR SELECT USING (auth.uid() IS NOT NULL);

-- 5. Create INSERT policy (allowing workspace owners or admins to add members, or owners of the workspace row to add the initial owner member)
CREATE POLICY "workspace_members_insert" ON workspace_members
  FOR INSERT WITH CHECK (
    -- You are the owner of the workspace row in the workspaces table (needed when creating the workspace)
    workspace_id IN (
      SELECT id FROM workspaces WHERE owner_id = auth.uid()
    ) OR
    -- Or you are already an owner/admin of the workspace
    public.is_workspace_admin(workspace_id, auth.uid())
  );

-- 6. Create UPDATE policy (allowing owners/admins to change roles)
CREATE POLICY "workspace_members_update" ON workspace_members
  FOR UPDATE USING (
    workspace_id IN (
      SELECT id FROM workspaces WHERE owner_id = auth.uid()
    ) OR
    public.is_workspace_admin(workspace_id, auth.uid())
  );

-- 7. Create DELETE policy (allowing owners/admins to remove members)
CREATE POLICY "workspace_members_delete" ON workspace_members
  FOR DELETE USING (
    workspace_id IN (
      SELECT id FROM workspaces WHERE owner_id = auth.uid()
    ) OR
    public.is_workspace_admin(workspace_id, auth.uid())
  );
