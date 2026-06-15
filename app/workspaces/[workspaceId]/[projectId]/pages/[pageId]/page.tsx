'use client';

import { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import type { Workspace, Project, Page } from '@/types/pm';
import { getWorkspace } from '@/lib/pm/workspaces';
import { getProject } from '@/lib/pm/projects';
import { getPages, getPage, updatePage, deletePage, createPage } from '@/lib/pm/pages';
import { InlineEdit } from '@/components/pm/InlineEdit';
import { FilePlus2, Save } from 'lucide-react';
import { MarkdownEditor, parseMarkdown } from '@/components/pm/MarkdownEditor';

interface PageDetailProps {
  params: Promise<{ workspaceId: string; projectId: string; pageId: string }>;
}

export default function PageDetailPage({ params }: PageDetailProps) {
  const router = useRouter();
  const resolvedParams = use(params);
  const workspaceId = resolvedParams.workspaceId;
  const projectId = resolvedParams.projectId;
  const pageId = resolvedParams.pageId;

  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [project, setProject] = useState<Project | null>(null);
  const [pages, setPages] = useState<Page[]>([]);
  const [currentPage, setCurrentPage] = useState<Page | null>(null);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);

  // Content/Details Editor State
  const [title, setTitle] = useState('');
  const [icon, setIcon] = useState('📄');
  const [markdown, setMarkdown] = useState('');
  const [isPublished, setIsPublished] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDirty, setIsDirty] = useState(false);

  // New Child Page modal state (local)
  const [newChildTitle, setNewChildTitle] = useState('');
  const [showChildModal, setShowChildModal] = useState(false);
  const [childCreating, setChildCreating] = useState(false);

  const supabase = createClient();

  const loadDataAndPage = async () => {
    const [pagesRes, pageRes] = await Promise.all([
      getPages(supabase, workspaceId, projectId),
      getPage(supabase, pageId),
    ]);

    if (pagesRes.data) {
      setPages(pagesRes.data);
    }

    if (pageRes.error || !pageRes.data) {
      router.push(`/workspaces/${workspaceId}/${projectId}/pages`);
      return;
    }

    const pageData = pageRes.data;
    setCurrentPage(pageData);
    setTitle(pageData.title);
    setIcon(pageData.icon || '📄');
    setIsPublished(pageData.is_published);

    // Extract markdown text from JSONB content
    const contentObj = pageData.content as any;
    const extractedMarkdown = contentObj?.markdown || '';
    setMarkdown(extractedMarkdown);
    setIsDirty(false);
  };

  useEffect(() => {
    async function loadShell() {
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
      await loadDataAndPage();
      setLoading(false);
    }
    loadShell();
  }, [workspaceId, projectId, pageId, router, supabase]);

  const handleSave = async (updatedTitle = title, updatedIcon = icon, updatedPublished = isPublished) => {
    setIsSaving(true);
    setError(null);

    const { error: err } = await updatePage(supabase, pageId, {
      title: updatedTitle,
      icon: updatedIcon,
      is_published: updatedPublished,
      content: { markdown },
    });

    if (err) {
      setError(err.message);
    } else {
      setIsDirty(false);
      // Reload pages list in case title/icon changed
      const pagesRes = await getPages(supabase, workspaceId, projectId);
      if (pagesRes.data) setPages(pagesRes.data);
    }
    setIsSaving(false);
  };

  const handleTitleSave = async (newTitle: string) => {
    setTitle(newTitle);
    await handleSave(newTitle, icon, isPublished);
  };

  const handleIconChange = async (newIcon: string) => {
    setIcon(newIcon);
    await handleSave(title, newIcon, isPublished);
  };

  const handlePublishToggle = async () => {
    const nextPublished = !isPublished;
    setIsPublished(nextPublished);
    await handleSave(title, icon, nextPublished);
  };

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this page and all its sub-pages?')) return;
    setIsDeleting(true);
    const { error: err } = await deletePage(supabase, pageId);
    if (err) {
      setError(err.message);
      setIsDeleting(false);
    } else {
      router.push(`/workspaces/${workspaceId}/${projectId}/pages`);
    }
  };

  const handleCreateChildPage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChildTitle.trim() || !userId) return;

    setChildCreating(true);

    const { data, error: err } = await createPage(supabase, {
      workspace_id: workspaceId,
      project_id: projectId,
      parent_id: pageId,
      title: newChildTitle.trim(),
      author_id: userId,
      icon: '📄',
    });

    if (err) {
      alert(err.message);
      setChildCreating(false);
    } else if (data) {
      setNewChildTitle('');
      setShowChildModal(false);
      setChildCreating(false);
      router.push(`/workspaces/${workspaceId}/${projectId}/pages/${data.id}`);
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

  // Recursive Tree Node Renderer for Left Sidepanel
  const TreeNode = ({ node, depth = 0 }: { node: Page & { children: any[] }; depth: number }) => {
    const isCurrent = node.id === pageId;
    const hasChildren = node.children.length > 0;
    return (
      <div className="space-y-0.5">
        <div
          onClick={() => router.push(`/workspaces/${workspaceId}/${projectId}/pages/${node.id}`)}
          style={{ paddingLeft: `${depth * 12 + 8}px` }}
          className={`flex items-center justify-between py-1 px-2 rounded-lg cursor-pointer transition-colors text-xs ${
            isCurrent
              ? 'bg-pm/10 text-pm border-l-2 border-pm font-semibold'
              : 'hover:bg-surface/50 text-textmuted hover:text-textprimary font-medium'
          }`}
        >
          <div className="flex items-center gap-1.5 truncate">
            <span className="text-xs shrink-0">{node.icon || '📄'}</span>
            <span className="truncate">{node.title}</span>
          </div>
        </div>

        {hasChildren && (
          <div className="space-y-0.5">
            {node.children.map((child) => (
              <TreeNode key={child.id} node={child} depth={depth + 1} />
            ))}
          </div>
        )}
      </div>
    );
  };

  if (loading || !workspace || !project || !currentPage) {
    return (
      <div className="p-8 text-center text-sm text-textmuted animate-pulse">
        Loading wiki page...
      </div>
    );
  }

  return (
    <div className="flex min-h-[calc(100vh-var(--topbar-height))] bg-background">
      {/* Left side panel: tree explorer */}
      <div className="w-60 border-r border-border p-4 overflow-y-auto shrink-0 hidden md:block">
        <div className="flex items-center justify-between mb-4">
          <span className="text-[10px] uppercase font-bold tracking-wider text-textmuted">
            Wiki Pages
          </span>
          <button
            onClick={() => router.push(`/workspaces/${workspaceId}/${projectId}/pages`)}
            className="text-[10px] text-pm hover:underline font-semibold"
          >
            ← View Index
          </button>
        </div>

        <div className="space-y-1">
          {pageTree.map((rootNode) => (
            <TreeNode key={rootNode.id} node={rootNode} depth={0} />
          ))}
        </div>
      </div>

      {/* Main editor / canvas area */}
      <div className="flex-1 px-8 py-6 max-w-4xl mx-auto flex flex-col min-w-0">
        {error && (
          <div className="mb-4 text-xs bg-danger/10 border border-danger/20 text-danger rounded-lg p-3">
            {error}
          </div>
        )}

        {/* Page Top Actions Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4 mb-6">
          <div className="flex items-center gap-3 min-w-0">
            {/* Icon Selector */}
            <select
              value={icon}
              onChange={(e) => handleIconChange(e.target.value)}
              className="text-lg bg-surface border border-border rounded-lg p-1 text-center cursor-pointer outline-none shrink-0"
            >
              <option value="📄">📄</option>
              <option value="💡">💡</option>
              <option value="🚀">🚀</option>
              <option value="⚙️">⚙️</option>
              <option value="📚">📚</option>
              <option value="🛠️">🛠️</option>
              <option value="🎨">🎨</option>
            </select>

            {/* Editable Title */}
            <div className="text-lg font-bold tracking-tight text-textprimary min-w-0 flex-1">
              <InlineEdit
                value={title}
                onSave={handleTitleSave}
                placeholder="Page Title"
                className="focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Save Status indicator */}
            {isDirty && (
              <span className="text-[10px] font-mono text-amber-500 mr-2 inline-flex items-center gap-1 animate-pulse">
                <FilePlus2 className="h-3 w-3" /> Unsaved Changes
              </span>
            )}
            {!isDirty && (
              <span className="text-[10px] font-mono text-success mr-2 inline-flex items-center gap-1">
                <Save className="h-3 w-3" /> Saved
              </span>
            )}

            {/* Quick action buttons */}
            <button
              onClick={() => setShowChildModal(true)}
              className="h-7 px-2.5 border border-border hover:bg-border/30 text-textprimary text-[10px] font-semibold rounded-lg transition-colors"
            >
              <FilePlus2 className="mr-1.5 h-3 w-3" /> Add Child Page
            </button>
            <button
              onClick={handlePublishToggle}
              className={`h-7 px-2.5 border text-[10px] font-semibold rounded-lg transition-colors ${
                isPublished
                  ? 'border-emerald-500/50 text-emerald-500 bg-emerald-500/10 hover:bg-emerald-500/20'
                  : 'border-border text-textmuted hover:text-textprimary hover:bg-border/30'
              }`}
            >
              {isPublished ? 'Published' : 'Draft'}
            </button>
            <button
              onClick={handleDelete}
              disabled={isDeleting}
              className="h-7 px-2.5 border border-border hover:border-danger/40 hover:text-danger text-textmuted text-[10px] font-semibold rounded-lg transition-colors disabled:opacity-50"
            >
              {isDeleting ? 'Deleting...' : 'Delete'}
            </button>
          </div>
        </div>

        {/* Content Editor Canvas */}
        <div className="flex-1 flex flex-col space-y-4">
          <div className="flex-1">
            <MarkdownEditor
              value={markdown}
              onChange={(val) => {
                setMarkdown(val);
                setIsDirty(true);
              }}
              placeholder="Start drafting your document in Markdown..."
              minRows={14}
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-4 border-t border-border">
            <button
              onClick={() => handleSave()}
              disabled={isSaving || !isDirty}
              className="h-8 px-4 bg-textprimary hover:bg-textprimary/90 text-background text-xs font-semibold rounded-lg flex items-center justify-center transition-all disabled:opacity-50 active:scale-[0.98]"
            >
              {isSaving ? 'Saving Changes...' : 'Save Page'}
            </button>
          </div>
        </div>
      </div>

      {/* New Child Page Modal */}
      {showChildModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
          onClick={() => setShowChildModal(false)}
        >
          <div
            className="w-full max-w-md bg-surface border border-border rounded-xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-semibold text-textprimary mb-1">Create Child Page</h3>
            <p className="text-xs text-textmuted mb-4 font-normal">
              Add a child node nested under &quot;{title}&quot;
            </p>

            <form onSubmit={handleCreateChildPage} className="space-y-4">
              <div>
                <label className="block text-[10px] font-semibold text-textmuted uppercase tracking-wider mb-1">
                  Page Title
                </label>
                <input
                  type="text"
                  value={newChildTitle}
                  onChange={(e) => setNewChildTitle(e.target.value)}
                  placeholder="e.g. Sub-Component Guidelines"
                  required
                  className="w-full h-8 px-3 rounded-lg border border-border bg-background text-xs text-textprimary placeholder-textmuted focus:border-pm focus:outline-none transition-colors"
                />
              </div>

              <div className="flex items-center justify-end gap-2 mt-6">
                <button
                  type="button"
                  onClick={() => setShowChildModal(false)}
                  className="h-8 px-3 border border-border hover:bg-border/30 text-textprimary text-xs font-semibold rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={childCreating}
                  className="h-8 px-3 bg-textprimary hover:bg-textprimary/90 text-background text-xs font-semibold rounded-lg flex items-center justify-center transition-all disabled:opacity-50 active:scale-[0.98]"
                >
                  {childCreating ? 'Creating...' : 'Create Child Page'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
