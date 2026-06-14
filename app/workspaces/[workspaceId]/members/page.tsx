'use client';

import { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import type { Workspace, Project, WorkspaceRole } from '@/types/pm';
import { getWorkspace, removeMember, updateMemberRole } from '@/lib/pm/workspaces';
import { getProjects } from '@/lib/pm/projects';
import { PMSidebar } from '@/components/pm/layout/PMSidebar';
import { PMTopbar } from '@/components/pm/layout/PMTopbar';

interface MembersPageProps {
  params: Promise<{ workspaceId: string }>;
}

interface EnrichedMember {
  id: string;
  user_id: string;
  role: WorkspaceRole;
  display_name: string | null;
  joined_at: string;
  email: string;
}

export default function WorkspaceMembersPage({ params }: MembersPageProps) {
  const router = useRouter();
  const resolvedParams = use(params);
  const workspaceId = resolvedParams.workspaceId;

  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [members, setMembers] = useState<EnrichedMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);

  // Invitation Form
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<WorkspaceRole>('member');
  const [inviting, setInviting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const supabase = createClient();

  const loadMembers = async () => {
    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/members`);
      const body = await res.json();
      if (body.data) {
        setMembers(body.data);
      }
    } catch (err) {
      console.error('Failed to load workspace members:', err);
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

      const [wsRes, projectsRes] = await Promise.all([
        getWorkspace(supabase, workspaceId),
        getProjects(supabase, workspaceId),
      ]);

      if (wsRes.error || !wsRes.data) {
        router.replace('/workspaces');
        return;
      }

      setWorkspace(wsRes.data);
      setProjects(projectsRes.data ?? []);
      await loadMembers();
      setLoading(false);
    }
    loadData();
  }, [workspaceId, router, supabase]);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;

    setInviting(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/members`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), role }),
      });

      const body = await res.json();
      if (!res.ok || body.error) {
        setError(body.error || 'Failed to add member.');
      } else {
        setSuccess(`Successfully added user "${email}" to workspace.`);
        setEmail('');
        await loadMembers();
      }
    } catch (err) {
      setError('An unexpected error occurred.');
    }
    setInviting(false);
  };

  const handleRoleChange = async (memberUserId: string, newRole: WorkspaceRole) => {
    const { error } = await updateMemberRole(supabase, workspaceId, memberUserId, newRole);
    if (error) {
      setError(error.message);
    } else {
      setMembers((prev) =>
        prev.map((m) => (m.user_id === memberUserId ? { ...m, role: newRole } : m))
      );
    }
  };

  const handleRemove = async (memberUserId: string) => {
    const { error } = await removeMember(supabase, workspaceId, memberUserId);
    if (error) {
      setError(error.message);
    } else {
      setMembers((prev) => prev.filter((m) => m.user_id !== memberUserId));
    }
  };

  if (loading || !workspace) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <span className="text-sm text-textmuted animate-pulse">Loading members...</span>
      </div>
    );
  }

  const isAdminOrOwner = members.some(
    (m) => m.user_id === userId && (m.role === 'owner' || m.role === 'admin')
  );

  return (
    <div className="min-h-screen bg-background flex text-textprimary">
      {/* Left Sidebar */}
      <PMSidebar workspace={workspace} projects={projects} />

      {/* Main Container */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <PMTopbar
          breadcrumbs={[
            { label: workspace.name, href: `/workspaces/${workspace.id}` },
            { label: 'Members' },
          ]}
          workspaceId={workspace.id}
          userId={userId ?? undefined}
        />

        {/* Content Pane */}
        <main className="flex-1 overflow-y-auto px-8 py-10 max-w-4xl grid md:grid-cols-3 gap-12">
          {/* Members List (col-span-2) */}
          <div className="md:col-span-2">
            <h1 className="text-xl font-bold tracking-tight text-textprimary mb-1">Members</h1>
            <p className="text-xs text-textmuted mb-6">Users who have access to this workspace</p>

            {error && (
              <div className="mb-4 text-xs bg-danger/10 border border-danger/20 text-danger rounded-lg p-3">
                {error}
              </div>
            )}

            {success && (
              <div className="mb-4 text-xs bg-success/10 border border-success/20 text-success rounded-lg p-3">
                {success}
              </div>
            )}

            <div className="border border-border rounded-xl overflow-hidden bg-surface">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border bg-border/20 text-[10px] uppercase font-semibold text-textmuted tracking-wider">
                    <th className="p-3">User</th>
                    <th className="p-3">Role</th>
                    {isAdminOrOwner && <th className="p-3 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-xs">
                  {members.map((member) => (
                    <tr key={member.id} className="hover:bg-border/10 transition-colors">
                      <td className="p-3">
                        <div className="font-semibold text-textprimary">
                          {member.display_name || member.email.split('@')[0]}
                        </div>
                        <div className="text-[10px] text-textmuted mt-0.5">{member.email}</div>
                      </td>
                      <td className="p-3">
                        {isAdminOrOwner && member.user_id !== userId && member.role !== 'owner' ? (
                          <select
                            value={member.role}
                            onChange={(e) => handleRoleChange(member.user_id, e.target.value as WorkspaceRole)}
                            className="bg-background border border-border rounded px-2 py-1 text-xs text-textprimary focus:outline-none"
                          >
                            <option value="admin">Admin</option>
                            <option value="member">Member</option>
                            <option value="viewer">Viewer</option>
                            <option value="guest">Guest</option>
                          </select>
                        ) : (
                          <span className="capitalize">{member.role}</span>
                        )}
                      </td>
                      {isAdminOrOwner && (
                        <td className="p-3 text-right">
                          {member.user_id !== userId && member.role !== 'owner' && (
                            <button
                              onClick={() => handleRemove(member.user_id)}
                              className="text-[10px] text-danger hover:underline"
                            >
                              Remove
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Add Member Form (col-span-1) */}
          {isAdminOrOwner && (
            <div className="md:col-span-1">
              <div className="bg-surface border border-border rounded-xl p-6">
                <h3 className="text-sm font-semibold text-textprimary mb-1">Add Member</h3>
                <p className="text-xs text-textmuted mb-4 font-normal">Add users registered in database</p>

                <form onSubmit={handleInvite} className="space-y-4">
                  <div>
                    <label className="block text-[10px] font-semibold text-textmuted uppercase tracking-wider mb-1">
                      User Email
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="teammate@company.com"
                      required
                      className="w-full h-8 px-3 rounded-lg border border-border bg-background text-xs text-textprimary placeholder-textmuted focus:border-pm focus:outline-none transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-semibold text-textmuted uppercase tracking-wider mb-1">
                      Workspace Role
                    </label>
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value as WorkspaceRole)}
                      className="w-full h-8 px-2 rounded-lg border border-border bg-background text-xs text-textprimary focus:border-pm focus:outline-none transition-colors"
                    >
                      <option value="member">Member</option>
                      <option value="admin">Admin</option>
                      <option value="viewer">Viewer</option>
                      <option value="guest">Guest</option>
                    </select>
                  </div>

                  <button
                    type="submit"
                    disabled={inviting}
                    className="w-full h-8 bg-textprimary hover:bg-textprimary/90 text-background text-xs font-semibold rounded-lg flex items-center justify-center transition-all disabled:opacity-50 active:scale-[0.98]"
                  >
                    {inviting ? 'Adding...' : 'Add Member'}
                  </button>
                </form>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
