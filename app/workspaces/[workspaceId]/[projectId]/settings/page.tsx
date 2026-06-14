'use client';

import { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import type { Workspace, Project, WorkspaceRole } from '@/types/pm';
import { getWorkspace } from '@/lib/pm/workspaces';
import { getProjects, getProject, updateProject, deleteProject, getProjectMembers, addProjectMember, removeProjectMember } from '@/lib/pm/projects';
import { PMSidebar } from '@/components/pm/layout/PMSidebar';
import { PMTopbar } from '@/components/pm/layout/PMTopbar';
import { ConfirmDialog } from '@/components/pm/ConfirmDialog';

interface ProjectSettingsPageProps {
  params: Promise<{ workspaceId: string; projectId: string }>;
}

interface WorkspaceMemberEnriched {
  user_id: string;
  email: string;
  display_name: string | null;
}

interface ProjectMemberEnriched {
  user_id: string;
  role: WorkspaceRole;
  email: string;
  display_name: string | null;
}

export default function ProjectSettingsPage({ params }: ProjectSettingsPageProps) {
  const router = useRouter();
  const resolvedParams = use(params);
  const workspaceId = resolvedParams.workspaceId;
  const projectId = resolvedParams.projectId;

  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);

  // Project details forms
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState('#3B82F6');
  const [saving, setSaving] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Members lists
  const [workspaceMembers, setWorkspaceMembers] = useState<WorkspaceMemberEnriched[]>([]);
  const [projectMembers, setProjectMembers] = useState<ProjectMemberEnriched[]>([]);
  const [addingMemberId, setAddingMemberId] = useState('');
  const [addingRole, setAddingRole] = useState<WorkspaceRole>('member');
  const [updatingMembers, setUpdatingMembers] = useState(false);

  const supabase = createClient();

  const loadMemberDetails = async () => {
    try {
      // 1. Fetch workspace members via oursecure API
      const wsRes = await fetch(`/api/workspaces/${workspaceId}/members`);
      const wsBody = await wsRes.json();
      const wsMems: WorkspaceMemberEnriched[] = wsBody.data ?? [];
      setWorkspaceMembers(wsMems);

      // 2. Fetch project members
      const projMemsRes = await getProjectMembers(supabase, projectId);
      const projMemsRaw = projMemsRes.data ?? [];

      // Enrich project members with email and display name from workspace members
      const enrichedProjMems: ProjectMemberEnriched[] = projMemsRaw.map((pm) => {
        const match = wsMems.find((wm) => wm.user_id === pm.user_id);
        return {
          user_id: pm.user_id,
          role: pm.role,
          email: match?.email || 'Unknown',
          display_name: match?.display_name || null,
        };
      });
      setProjectMembers(enrichedProjMems);
    } catch (err) {
      console.error('Failed to load project members:', err);
    }
  };

  useEffect(() => {
    async function loadData() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.replace('/login');
        return;
      }
      setUserId(user.id);

      const [wsRes, projectsRes, projectRes] = await Promise.all([
        getWorkspace(supabase, workspaceId),
        getProjects(supabase, workspaceId),
        getProject(supabase, projectId),
      ]);

      if (wsRes.error || !wsRes.data || projectRes.error || !projectRes.data) {
        router.replace(`/workspaces/${workspaceId}`);
        return;
      }

      setWorkspace(wsRes.data);
      setProjects(projectsRes.data ?? []);
      setProject(projectRes.data);
      setName(projectRes.data.name);
      setDescription(projectRes.data.description ?? '');
      setColor(projectRes.data.color);

      await loadMemberDetails();
      setLoading(false);
    }
    loadData();
  }, [workspaceId, projectId, router, supabase]);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);

    const { error } = await updateProject(supabase, projectId, {
      name,
      description: description || undefined,
      color,
    });

    if (error) {
      setError(error.message);
    } else {
      setSuccess('Project settings saved successfully.');
      // Refresh project list & active project
      const listRes = await getProjects(supabase, workspaceId);
      if (listRes.data) setProjects(listRes.data);
      const projRes = await getProject(supabase, projectId);
      if (projRes.data) setProject(projRes.data);
    }
    setSaving(false);
  };

  const handleDelete = async () => {
    setError(null);
    const { error } = await deleteProject(supabase, projectId);
    if (error) {
      setError(error.message);
    } else {
      router.push(`/workspaces/${workspaceId}`);
    }
  };

  const handleAddProjectMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addingMemberId) return;

    setUpdatingMembers(true);
    setError(null);

    const { error } = await addProjectMember(supabase, projectId, addingMemberId, addingRole);
    if (error) {
      setError(error.message);
    } else {
      setAddingMemberId('');
      await loadMemberDetails();
    }
    setUpdatingMembers(false);
  };

  const handleRemoveProjectMember = async (targetUserId: string) => {
    setUpdatingMembers(true);
    setError(null);

    const { error } = await removeProjectMember(supabase, projectId, targetUserId);
    if (error) {
      setError(error.message);
    } else {
      await loadMemberDetails();
    }
    setUpdatingMembers(false);
  };

  if (loading || !workspace || !project) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <span className="text-sm text-textmuted animate-pulse">Loading project settings...</span>
      </div>
    );
  }

  // Find workspace members who are NOT project members yet
  const nonProjectMembers = workspaceMembers.filter(
    (wm) => !projectMembers.some((pm) => pm.user_id === wm.user_id)
  );

  return (
    <div className="min-h-screen bg-background flex text-textprimary">
      {/* Left Sidebar */}
      <PMSidebar workspace={workspace} projects={projects} activeProjectId={projectId} />

      {/* Main Container */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <PMTopbar
          breadcrumbs={[
            { label: workspace.name, href: `/workspaces/${workspace.id}` },
            { label: project.name, href: `/workspaces/${workspace.id}/${project.id}` },
            { label: 'Settings' },
          ]}
          workspaceId={workspace.id}
          userId={userId ?? undefined}
        />

        {/* Content Pane */}
        <main className="flex-1 overflow-y-auto px-8 py-10 max-w-4xl grid md:grid-cols-3 gap-12">
          {/* Form settings */}
          <div className="md:col-span-2 space-y-8">
            <div>
              <h1 className="text-xl font-bold tracking-tight text-textprimary mb-1">Project Settings</h1>
              <p className="text-xs text-textmuted">Manage details and styling for {project.name}</p>
            </div>

            {error && (
              <div className="text-xs bg-danger/10 border border-danger/20 text-danger rounded-lg p-3">
                {error}
              </div>
            )}

            {success && (
              <div className="text-xs bg-success/10 border border-success/20 text-success rounded-lg p-3">
                {success}
              </div>
            )}

            <form onSubmit={handleUpdate} className="space-y-6">
              <div>
                <label className="block text-[10px] font-semibold text-textmuted uppercase tracking-wider mb-1">
                  Project Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="w-full h-8 px-3 rounded-lg border border-border bg-surface text-xs text-textprimary placeholder-textmuted focus:border-pm focus:outline-none transition-colors"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-semibold text-textmuted uppercase tracking-wider mb-1">
                    Identifier (Code)
                  </label>
                  <input
                    type="text"
                    value={project.identifier}
                    disabled
                    className="w-full h-8 px-3 rounded-lg border border-border bg-surface text-xs text-textmuted opacity-60 font-mono uppercase"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-semibold text-textmuted uppercase tracking-wider mb-1">
                    Theme Color
                  </label>
                  <input
                    type="color"
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    className="w-full h-8 rounded-lg border border-border bg-surface cursor-pointer focus:outline-none p-0.5"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-textmuted uppercase tracking-wider mb-1">
                  Description
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What is this project's scope?"
                  rows={4}
                  className="w-full p-3 rounded-lg border border-border bg-surface text-xs text-textprimary placeholder-textmuted focus:border-pm focus:outline-none transition-colors resize-none"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="h-8 px-4 bg-textprimary hover:bg-textprimary/90 text-background text-xs font-semibold rounded-lg flex items-center justify-center transition-all disabled:opacity-50 active:scale-[0.98]"
                >
                  {saving ? 'Saving...' : 'Save Settings'}
                </button>
              </div>
            </form>

            {/* Project Members List */}
            <div className="pt-8 border-t border-border">
              <h2 className="text-sm font-semibold text-textprimary mb-1">Project Members</h2>
              <p className="text-xs text-textmuted mb-4">Users linked to this project track</p>

              <div className="border border-border rounded-xl overflow-hidden bg-surface">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-border bg-border/20 text-[10px] uppercase font-semibold text-textmuted tracking-wider">
                      <th className="p-3">User</th>
                      <th className="p-3">Role</th>
                      <th className="p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border text-xs">
                    {projectMembers.map((member) => (
                      <tr key={member.user_id} className="hover:bg-border/10 transition-colors">
                        <td className="p-3">
                          <div className="font-semibold text-textprimary">
                            {member.display_name || member.email.split('@')[0]}
                          </div>
                          <div className="text-[10px] text-textmuted">{member.email}</div>
                        </td>
                        <td className="p-3 capitalize">{member.role}</td>
                        <td className="p-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleRemoveProjectMember(member.user_id)}
                            disabled={updatingMembers}
                            className="text-[10px] text-danger hover:underline disabled:opacity-50"
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                    {projectMembers.length === 0 && (
                      <tr>
                        <td colSpan={3} className="p-4 text-center text-textmuted">
                          No members assigned to this project yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="pt-8 border-t border-border">
              <h2 className="text-sm font-semibold text-danger mb-1">Danger Zone</h2>
              <p className="text-xs text-textmuted mb-4">
                Deleting this project will permanently delete all task board columns, comments, page documentation, and relation references.
              </p>
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                className="h-8 px-3 border border-danger/30 hover:bg-danger/10 text-danger text-xs font-semibold rounded-lg inline-flex items-center justify-center transition-colors"
              >
                Delete Project
              </button>
            </div>
          </div>

          {/* Add member box */}
          <div className="md:col-span-1">
            <div className="bg-surface border border-border rounded-xl p-6">
              <h3 className="text-sm font-semibold text-textprimary mb-1">Add Project Member</h3>
              <p className="text-xs text-textmuted mb-4 font-normal">Add members from the workspace</p>

              {nonProjectMembers.length === 0 ? (
                <p className="text-xs text-textmuted">
                  All workspace members are already members of this project.
                </p>
              ) : (
                <form onSubmit={handleAddProjectMember} className="space-y-4">
                  <div>
                    <label className="block text-[10px] font-semibold text-textmuted uppercase tracking-wider mb-1">
                      Teammate
                    </label>
                    <select
                      value={addingMemberId}
                      onChange={(e) => setAddingMemberId(e.target.value)}
                      required
                      className="w-full h-8 px-2 rounded-lg border border-border bg-background text-xs text-textprimary focus:border-pm focus:outline-none transition-colors"
                    >
                      <option value="">Select teammate...</option>
                      {nonProjectMembers.map((member) => (
                        <option key={member.user_id} value={member.user_id}>
                          {member.display_name || member.email}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-semibold text-textmuted uppercase tracking-wider mb-1">
                      Project Role
                    </label>
                    <select
                      value={addingRole}
                      onChange={(e) => setAddingRole(e.target.value as WorkspaceRole)}
                      className="w-full h-8 px-2 rounded-lg border border-border bg-background text-xs text-textprimary focus:border-pm focus:outline-none transition-colors"
                    >
                      <option value="member">Member</option>
                      <option value="admin">Admin</option>
                      <option value="viewer">Viewer</option>
                    </select>
                  </div>

                  <button
                    type="submit"
                    disabled={updatingMembers || !addingMemberId}
                    className="w-full h-8 bg-textprimary hover:bg-textprimary/90 text-background text-xs font-semibold rounded-lg flex items-center justify-center transition-all disabled:opacity-50 active:scale-[0.98]"
                  >
                    Add to Project
                  </button>
                </form>
              )}
            </div>
          </div>
        </main>
      </div>

      <ConfirmDialog
        open={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleDelete}
        title="Delete Project"
        description="Are you absolutely sure you want to delete this project? This action is irreversible and deletes all project-level task and wiki data."
        confirmLabel="Yes, delete project"
        isDestructive={true}
      />
    </div>
  );
}
