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
      <div className="min-h-screen bg-background flex items-center justify-center">
        <span className="text-sm text-textmuted animate-pulse">Loading workspace details...</span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex text-textprimary">
      {/* Left Sidebar */}
      <PMSidebar workspace={workspace} projects={projects} />

      {/* Main Container */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <PMTopbar
          breadcrumbs={[{ label: workspace.name }]}
          workspaceId={workspace.id}
          userId={userId ?? undefined}
        />

        {/* Content Pane */}
        <main className="flex-1 overflow-y-auto px-8 py-10">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-xl font-bold tracking-tight text-textprimary">{workspace.name}</h1>
              <p className="text-xs text-textmuted mt-1">
                {workspace.description || 'Welcome to your workspace project panel'}
              </p>
            </div>
            <button
              onClick={() => setShowModal(true)}
              className="h-8 px-3 bg-textprimary hover:bg-textprimary/90 text-background text-xs font-semibold rounded-lg flex items-center justify-center transition-all active:scale-[0.98]"
            >
              ⊕ Create Project
            </button>
          </div>

          {/* Projects Grid */}
          {projects.length === 0 ? (
            <div className="border border-dashed border-border rounded-xl p-16 text-center bg-surface/30">
              <span className="text-3xl text-textmuted block mb-3">⊞</span>
              <p className="text-sm font-semibold text-textprimary">No projects created yet</p>
              <p className="text-xs text-textmuted mt-1 max-w-xs mx-auto">
                Create a project to start collaborating on tasks, kanban boards, sprints, and wiki pages.
              </p>
              <button
                onClick={() => setShowModal(true)}
                className="mt-4 h-8 px-3 border border-border hover:bg-border/30 text-textprimary text-xs font-semibold rounded-lg inline-flex items-center justify-center transition-colors"
              >
                Create Project
              </button>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {projects.map((project) => (
                <Link
                  key={project.id}
                  href={`/workspaces/${workspaceId}/${project.id}`}
                  className="bg-surface border border-border rounded-xl p-5 hover:border-pm/60 transition-all active:scale-[0.99] flex flex-col justify-between group h-36"
                >
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: project.color }}
                      />
                      <h3 className="text-sm font-semibold text-textprimary group-hover:text-pm transition-colors line-clamp-1">
                        {project.name}
                      </h3>
                    </div>
                    {project.description && (
                      <p className="text-xs text-textmuted line-clamp-2">{project.description}</p>
                    )}
                  </div>
                  <div className="flex items-center justify-between mt-4">
                    <span className="text-[10px] font-mono text-textmuted bg-border/40 px-2 py-0.5 rounded uppercase">
                      {project.identifier}
                    </span>
                    <span className="text-textmuted group-hover:text-textprimary transition-colors text-xs">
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
            className="w-full max-w-md bg-surface border border-border rounded-xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-semibold text-textprimary mb-1">New Project</h3>
            <p className="text-xs text-textmuted mb-4 font-normal">Add a new workspace product track</p>

            {error && (
              <div className="mb-4 text-xs bg-danger/10 border border-danger/20 text-danger rounded-lg p-3">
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
                  className="w-full h-8 px-3 rounded-lg border border-border bg-background text-xs text-textprimary placeholder-textmuted focus:border-pm focus:outline-none transition-colors"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-semibold text-textmuted uppercase tracking-wider mb-1">
                    Identifier (Short Code)
                  </label>
                  <input
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="MKT"
                    required
                    maxLength={5}
                    className="w-full h-8 px-3 rounded-lg border border-border bg-background text-xs text-textprimary placeholder-textmuted focus:border-pm focus:outline-none transition-colors uppercase font-mono"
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
                    className="w-full h-8 rounded-lg border border-border bg-background cursor-pointer focus:outline-none p-0.5"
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
                  placeholder="What is this project about?"
                  rows={3}
                  className="w-full p-3 rounded-lg border border-border bg-background text-xs text-textprimary placeholder-textmuted focus:border-pm focus:outline-none transition-colors resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 mt-6">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="h-8 px-3 border border-border hover:bg-border/30 text-textprimary text-xs font-semibold rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="h-8 px-3 bg-textprimary hover:bg-textprimary/90 text-background text-xs font-semibold rounded-lg flex items-center justify-center transition-all disabled:opacity-50 active:scale-[0.98]"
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
