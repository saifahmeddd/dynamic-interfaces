'use client';

import { useEffect, useState, use } from 'react';
import { FilePlus2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import type { Workspace, Project, Page } from '@/types/pm';
import { getWorkspace } from '@/lib/pm/workspaces';
import { getProject } from '@/lib/pm/projects';
import { getPages, createPage, deletePage } from '@/lib/pm/pages';

interface PagesIndexProps {
  params: Promise<{ workspaceId: string; projectId: string }>;
}

export default function PagesIndex({ params }: PagesIndexProps) {
  const router = useRouter();
  const resolvedParams = use(params);
  const workspaceId = resolvedParams.workspaceId;
  const projectId = resolvedParams.projectId;

  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [project, setProject] = useState<Project | null>(null);
  const [pages, setPages] = useState<Page[]>([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);

  // Form State
  const [title, setTitle] = useState('');
  const [parentId, setParentId] = useState<string>('');
  const [icon, setIcon] = useState('📄');
  const [creating, setCreating] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const supabase = createClient();

  const loadPagesList = async () => {
    const res = await getPages(supabase, workspaceId, projectId);
    setPages(res.data ?? []);
  };

  useEffect(() => {
    async function loadData() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.replace('/login');
        return;
      }
      setUserId(user.id);

      const [wsRes, projectRes] = await Promise.all([
        getWorkspace(supabase, workspaceId),
        getProject(supabase, projectId),
      ]);

      if (wsRes.error || !wsRes.data || projectRes.error || !projectRes.data) {
        router.replace(`/workspaces/${workspaceId}`);
        return;
      }

      setWorkspace(wsRes.data);
      setProject(projectRes.data);
      await loadPagesList();
      setLoading(false);
    }
    loadData();
  }, [workspaceId, projectId, router, supabase]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !userId) return;

    setCreating(true);
    setError(null);

    const { data, error: err } = await createPage(supabase, {
      workspace_id: workspaceId,
      project_id: projectId,
      parent_id: parentId || undefined,
      title: title.trim(),
      author_id: userId,
      icon: icon || undefined,
    });

    if (err) {
      setError(err.message);
      setCreating(false);
    } else if (data) {
      setTitle('');
      setParentId('');
      setIcon('📄');
      setShowModal(false);
      setCreating(false);
      router.push(`/workspaces/${workspaceId}/${projectId}/pages/${data.id}`);
    }
  };

  const handleDelete = async (pageId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this page and all its sub-pages?')) return;
    const { error: err } = await deletePage(supabase, pageId);
    if (err) {
      console.error(err.message);
    } else {
      await loadPagesList();
    }
  };

  // Build recursive tree node structure from flat page list
  const buildTree = (list: Page[], pId: string | null = null): (Page & { children: any[] })[] => {
    return list
      .filter((p) => p.parent_id === pId)
      .map((p) => ({
        ...p,
        children: buildTree(list, p.id),
      }))
      .sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
  };

  const pageTree = buildTree(pages, null);

  // Recursive Tree Node Renderer
  const TreeNode = ({ node, depth = 0 }: { node: Page & { children: any[] }; depth: number }) => {
    const hasChildren = node.children.length > 0;
    return (
      <div className="space-y-1">
        <div
          onClick={() => router.push(`/workspaces/${workspaceId}/${projectId}/pages/${node.id}`)}
          style={{ paddingLeft: `${depth * 16 + 8}px` }}
          className="flex items-center justify-between py-1.5 pr-2 rounded-lg hover:bg-surface/60 cursor-pointer group transition-colors text-xs"
        >
          <div className="flex items-center gap-2 truncate">
            <span className="text-sm select-none opacity-85">{node.icon || '📄'}</span>
            <span className="font-medium text-textprimary truncate">{node.title}</span>
          </div>

          <div className="flex items-center opacity-0 group-hover:opacity-100 transition-opacity gap-2 shrink-0">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setParentId(node.id);
                setShowModal(true);
              }}
              title="Add child page"
              className="text-[10px] text-textmuted hover:text-textprimary px-1 font-semibold"
            >
              <FilePlus2 className="h-3 w-3" /> Add
            </button>
            <button
              onClick={(e) => handleDelete(node.id, e)}
              className="text-[10px] text-danger hover:underline px-1"
            >
              Delete
            </button>
          </div>
        </div>

        {hasChildren && (
          <div className="space-y-1">
            {node.children.map((child) => (
              <TreeNode key={child.id} node={child} depth={depth + 1} />
            ))}
          </div>
        )}
      </div>
    );
  };

  if (loading || !workspace || !project) {
    return (
      <div className="p-8 text-center text-sm text-textmuted animate-pulse">
        Loading wiki...
      </div>
    );
  }

  return (
    <div className="px-8 py-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-lg font-bold tracking-tight text-textprimary">Project Wiki</h1>
          <p className="text-xs text-textmuted mt-1">Nestable project documentation, specifications, and notes</p>
        </div>
        <button
          onClick={() => {
            setParentId('');
            setShowModal(true);
          }}
          className="h-8 px-3 bg-textprimary hover:bg-textprimary/90 text-background text-xs font-semibold rounded-lg flex items-center justify-center transition-all active:scale-[0.98]"
        >
          <FilePlus2 className="mr-2 h-3.5 w-3.5" /> Create Page
        </button>
      </div>

      <div className="grid md:grid-cols-3 gap-8 items-start">
        {/* Left Side: Wiki Nested Tree */}
        <div className="md:col-span-2 bg-surface border border-border rounded-xl p-5 space-y-4">
          <h2 className="text-xs font-semibold text-textprimary uppercase tracking-wider">
            Documentation Tree
          </h2>

          <div className="space-y-2">
            {pageTree.map((rootNode) => (
              <TreeNode key={rootNode.id} node={rootNode} depth={0} />
            ))}

            {pages.length === 0 && (
              <div className="p-12 text-center border border-dashed border-border/60 rounded-xl bg-surface/30">
                <FilePlus2 className="mx-auto mb-2 h-6 w-6 text-textmuted" />
                <p className="text-sm font-semibold text-textprimary">Wiki is empty</p>
                <p className="text-xs text-textmuted mt-1 max-w-xs mx-auto">
                  Create structured wiki guides to keep team knowledge synced.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Quick Information Box */}
        <div className="bg-surface border border-border rounded-xl p-5 space-y-3.5 text-left">
          <h3 className="text-xs font-semibold text-textprimary uppercase tracking-wider">
            Using the Wiki
          </h3>
          <ul className="space-y-2 text-xs text-textmuted list-disc list-inside leading-relaxed">
            <li>Nestable hierarchical ordering.</li>
            <li>Fully supports markdown formatting, tables, lists, and code syntax block highlights.</li>
            <li>Use <strong>⊕ Add</strong> next to page titles to nest child pages.</li>
          </ul>
        </div>
      </div>

      {/* Page Creator Modal */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
          onClick={() => setShowModal(false)}
        >
          <div
            className="w-full max-w-md bg-surface border border-border rounded-xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-semibold text-textprimary mb-1">Create Page</h3>
            <p className="text-xs text-textmuted mb-4 font-normal">Add a new wiki documentation node</p>

            {error && (
              <div className="mb-4 text-xs bg-danger/10 border border-danger/20 text-danger rounded-lg p-3">
                {error}
              </div>
            )}

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-[10px] font-semibold text-textmuted uppercase tracking-wider mb-1">
                  Page Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. API Architecture Guidelines"
                  required
                  className="w-full h-8 px-3 rounded-lg border border-border bg-background text-xs text-textprimary placeholder-textmuted focus:border-pm focus:outline-none transition-colors"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-semibold text-textmuted uppercase tracking-wider mb-1">
                    Page Icon
                  </label>
                  <select
                    value={icon}
                    onChange={(e) => setIcon(e.target.value)}
                    className="w-full h-8 px-2 rounded-lg border border-border bg-background text-xs text-textprimary focus:border-pm focus:outline-none transition-colors"
                  >
                    <option value="📄">📄 Document</option>
                    <option value="💡">💡 Idea</option>
                    <option value="🚀">🚀 Release</option>
                    <option value="⚙️">⚙️ Setup</option>
                    <option value="📚">📚 Guide</option>
                    <option value="🛠️">🛠️ Dev Ops</option>
                    <option value="🎨">🎨 Design</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-semibold text-textmuted uppercase tracking-wider mb-1">
                    Parent Page
                  </label>
                  <select
                    value={parentId}
                    onChange={(e) => setParentId(e.target.value)}
                    className="w-full h-8 px-2 rounded-lg border border-border bg-background text-xs text-textprimary focus:border-pm focus:outline-none transition-colors"
                  >
                    <option value="">None (Top-Level)</option>
                    {pages.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title}
                      </option>
                    ))}
                  </select>
                </div>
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
                  {creating ? 'Creating...' : 'Create Page'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
