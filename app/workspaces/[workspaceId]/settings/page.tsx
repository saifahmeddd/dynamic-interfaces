'use client';

import { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import type { Workspace, Project } from '@/types/pm';
import { getWorkspace, updateWorkspace, deleteWorkspace } from '@/lib/pm/workspaces';
import { getProjects } from '@/lib/pm/projects';
import { PMSidebar } from '@/components/pm/layout/PMSidebar';
import { PMTopbar } from '@/components/pm/layout/PMTopbar';
import { ConfirmDialog } from '@/components/pm/ConfirmDialog';

interface SettingsPageProps {
  params: Promise<{ workspaceId: string }>;
}

export default function WorkspaceSettingsPage({ params }: SettingsPageProps) {
  const router = useRouter();
  const resolvedParams = use(params);
  const workspaceId = resolvedParams.workspaceId;

  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);

  // Form states
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const supabase = createClient();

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
        console.error('Workspace load error:', wsRes.error);
        router.replace('/workspaces');
        return;
      }

      setWorkspace(wsRes.data);
      setName(wsRes.data.name);
      setSlug(wsRes.data.slug);
      setDescription(wsRes.data.description ?? '');
      setProjects(projectsRes.data ?? []);
      setLoading(false);
    }
    loadData();
  }, [workspaceId, router, supabase]);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);

    const { error } = await updateWorkspace(supabase, workspaceId, {
      name,
      slug,
      description: description || undefined,
    });

    if (error) {
      setError(error.message);
    } else {
      setSuccess('Workspace settings saved successfully.');
      // Refresh workspace data
      const updatedWs = await getWorkspace(supabase, workspaceId);
      if (updatedWs.data) setWorkspace(updatedWs.data);
    }
    setSaving(false);
  };

  const handleDelete = async () => {
    setError(null);
    const { error } = await deleteWorkspace(supabase, workspaceId);
    if (error) {
      setError(error.message);
    } else {
      router.push('/workspaces');
    }
  };

  if (loading || !workspace) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <span className="text-sm text-textmuted animate-pulse">Loading settings...</span>
      </div>
    );
  }

  const isOwner = workspace.owner_id === userId;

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
            { label: 'Settings' },
          ]}
          workspaceId={workspace.id}
          userId={userId ?? undefined}
        />

        {/* Content Pane */}
        <main className="flex-1 overflow-y-auto px-8 py-10 max-w-2xl">
          <h1 className="text-xl font-bold tracking-tight text-textprimary mb-1">Workspace Settings</h1>
          <p className="text-xs text-textmuted mb-8">Manage workspace settings and administrative options</p>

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

          <form onSubmit={handleUpdate} className="space-y-6">
            <div>
              <label className="block text-[10px] font-semibold text-textmuted uppercase tracking-wider mb-1">
                Workspace Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full h-8 px-3 rounded-lg border border-border bg-surface text-xs text-textprimary placeholder-textmuted focus:border-pm focus:outline-none transition-colors"
              />
            </div>

            <div>
              <label className="block text-[10px] font-semibold text-textmuted uppercase tracking-wider mb-1">
                Workspace Slug
              </label>
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                required
                className="w-full h-8 px-3 rounded-lg border border-border bg-surface text-xs text-textprimary placeholder-textmuted focus:border-pm focus:outline-none transition-colors font-mono"
              />
            </div>

            <div>
              <label className="block text-[10px] font-semibold text-textmuted uppercase tracking-wider mb-1">
                Description
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Brief details about the company..."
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

          {isOwner && (
            <div className="mt-12 pt-8 border-t border-border">
              <h2 className="text-sm font-semibold text-danger mb-1">Danger Zone</h2>
              <p className="text-xs text-textmuted mb-4">
                Deleting this workspace is permanent and will delete all associated projects, tasks, comments, and pages.
              </p>
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                className="h-8 px-3 border border-danger/30 hover:bg-danger/10 text-danger text-xs font-semibold rounded-lg inline-flex items-center justify-center transition-colors"
              >
                Delete Workspace
              </button>
            </div>
          )}
        </main>
      </div>

      <ConfirmDialog
        open={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleDelete}
        title="Delete Workspace"
        description="Are you absolutely sure you want to delete this workspace? This action is irreversible and deletes all project and task data."
        confirmLabel="Yes, delete workspace"
        isDestructive={true}
      />
    </div>
  );
}
