'use client';

import { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import type { Workspace, Project } from '@/types/pm';
import { getWorkspace } from '@/lib/pm/workspaces';
import { getProjects, createProject } from '@/lib/pm/projects';
import { PMSidebar } from '@/components/pm/layout/PMSidebar';
import { PMTopbar } from '@/components/pm/layout/PMTopbar';
import Link from 'next/link';
import { FolderOpen, LayoutGrid } from 'lucide-react';

interface WorkspacePageProps {
  params: Promise<{ workspaceId: string }>;
}

export default function WorkspacePage({ params }: WorkspacePageProps) {
  const router = useRouter();
  const resolvedParams = use(params);
  const workspaceId = resolvedParams.workspaceId;

  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);

  // Project form state
  const [name, setName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState('#3B82F6');
  const [creating, setCreating] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
      setProjects(projectsRes.data ?? []);
      setLoading(false);
    }
    loadData();
  }, [workspaceId, router, supabase]);

  const handleNameChange = (val: string) => {
    setName(val);
    // Auto generate 3 letter uppercase identifier from name
    const id = val
      .toUpperCase()
      .replace(/[^A-Z]/g, '')
      .slice(0, 3);
    setIdentifier(id);
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !identifier.trim()) return;

    setCreating(true);
    setError(null);

    const { data, error } = await createProject(supabase, {
      workspace_id: workspaceId,
      name,
      identifier: identifier.toUpperCase(),
      description: description || undefined,
      color,
    });

    if (error) {
      setError(error.message);
      setCreating(false);
    } else if (data) {
      setProjects((prev) => [...prev, data]);
      setName('');
      setIdentifier('');
      setDescription('');
      setColor('#3B82F6');
      setShowModal(false);
      setCreating(false);
    }
  };

  if (loading || !workspace) {
    return (
      <div className="min-h-screen bg-background text-textprimary">
        <div className="flex min-h-screen items-center justify-center">
          <span className="text-sm text-textmuted/80 animate-pulse">Loading workspace details...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-textprimary">
      {/* Left Sidebar */}
      <PMSidebar workspace={workspace} projects={projects} />

      {/* Main Container */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <PMTopbar
          breadcrumbs={[{ label: workspace.name }]}
          workspaceId={workspace.id}
          userId={userId ?? undefined}
        />

        {/* Content Pane */}
        <main className="flex-1 overflow-y-auto px-8 py-10">
          <div className="mb-8 flex items-end justify-between gap-6">
            <div>
              <h1 className="text-xl font-semibold tracking-[-0.015em] text-textprimary">{workspace.name}</h1>
              <p className="mt-1 text-xs text-textmuted">
                {workspace.description || 'Welcome to your workspace project panel'}
              </p>
            </div>
              <button
              onClick={() => setShowModal(true)}
              className="inline-flex h-9 items-center justify-center rounded-lg bg-textprimary px-4 text-xs font-semibold text-background shadow-sm transition-all hover:bg-textprimary/90 active:scale-[0.98]"
            >
              <LayoutGrid className="mr-2 h-3.5 w-3.5" /> Create Project
            </button>
          </div>

          {/* Projects Grid */}
          {projects.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border/80 bg-surface/30 p-16 text-center shadow-sm">
              <FolderOpen className="mx-auto mb-3 h-8 w-8 text-textmuted" />
              <p className="text-sm font-semibold text-textprimary">No projects created yet</p>
              <p className="mx-auto mt-1 max-w-xs text-xs text-textmuted">
                Create a project to start collaborating on tasks, kanban boards, sprints, and wiki pages.
              </p>
              <button
                onClick={() => setShowModal(true)}
                className="mt-4 inline-flex h-9 items-center justify-center rounded-lg border border-border/80 bg-surface/60 px-4 text-xs font-semibold text-textprimary transition-colors hover:bg-border/30 active:scale-[0.98]"
              >
                Create Project
              </button>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {projects.map((project) => (
                <Link
                  key={project.id}
                  href={`/workspaces/${workspaceId}/${project.id}`}
                  className="group flex h-36 flex-col justify-between rounded-2xl border border-border/80 bg-surface/80 p-5 shadow-sm transition-all duration-150 hover:-translate-y-0.5 hover:border-pm/50 hover:shadow-md active:scale-[0.99]"
                >
                  <div>
                    <div className="mb-2 flex items-center gap-2">
                      <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: project.color }}
                      />
                      <h3 className="line-clamp-1 text-sm font-semibold text-textprimary transition-colors group-hover:text-pm">
                        {project.name}
                      </h3>
                    </div>
                    {project.description && (
                      <p className="line-clamp-2 text-xs text-textmuted">{project.description}</p>
                    )}
                  </div>
                  <div className="mt-4 flex items-center justify-between">
                    <span className="rounded-md bg-border/40 px-2 py-1 text-[10px] font-mono uppercase tracking-[0.08em] text-textmuted">
                      {project.identifier}
                    </span>
                    <span className="text-xs text-textmuted transition-colors group-hover:text-textprimary">
                      Open Project →
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </main>
      </div>

      {/* Project Creator Modal */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
          onClick={() => setShowModal(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-border/80 bg-surface p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="mb-1 text-sm font-semibold text-textprimary">New Project</h3>
            <p className="mb-4 text-xs font-normal text-textmuted">Add a new workspace product track</p>

            {error && (
              <div className="mb-4 rounded-lg border border-danger/20 bg-danger/10 p-3 text-xs text-danger">
                {error}
              </div>
            )}

            <form onSubmit={handleCreateProject} className="space-y-4">
              <div>
                <label className="block text-[10px] font-semibold text-textmuted uppercase tracking-wider mb-1">
                  Project Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="Marketing Site"
                  required
                  className="h-9 w-full rounded-lg border border-border/80 bg-background px-3 text-xs text-textprimary placeholder-textmuted shadow-sm transition-colors focus:border-pm focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-textmuted">
                    Identifier (Short Code)
                  </label>
                  <input
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="MKT"
                    required
                    maxLength={5}
                    className="h-9 w-full rounded-lg border border-border/80 bg-background px-3 font-mono text-xs uppercase text-textprimary placeholder-textmuted shadow-sm transition-colors focus:border-pm focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-textmuted">
                    Theme Color
                  </label>
                  <input
                    type="color"
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    className="h-9 w-full cursor-pointer rounded-lg border border-border/80 bg-background p-0.5 shadow-sm focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-textmuted">
                  Description
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What is this project about?"
                  rows={3}
                  className="w-full resize-none rounded-lg border border-border/80 bg-background p-3 text-xs text-textprimary placeholder-textmuted shadow-sm transition-colors focus:border-pm focus:outline-none"
                />
              </div>

              <div className="mt-6 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="h-9 rounded-lg border border-border bg-surface/60 px-4 text-xs font-semibold text-textprimary transition-colors hover:bg-border/30 active:scale-[0.98]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="inline-flex h-9 items-center justify-center rounded-lg bg-textprimary px-4 text-xs font-semibold text-background transition-all hover:bg-textprimary/90 disabled:opacity-50 active:scale-[0.98]"
                >
                  {creating ? 'Creating...' : 'Create Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
