'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import type { Workspace } from '@/types/pm';
import { getWorkspacesForUser, createWorkspace } from '@/lib/pm/workspaces';
import Link from 'next/link';
import { FolderOpen, LayoutGrid } from 'lucide-react';

export default function WorkspacesPage() {
  const router = useRouter();
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);

  // Form state
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [creating, setCreating] = useState(false);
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

      const { data, error } = await getWorkspacesForUser(supabase, user.id);
      if (error) {
        console.error('Failed to load workspaces:', error);
      } else if (data) {
        setWorkspaces(data);
      }
      setLoading(false);
    }
    loadData();
  }, [router, supabase]);

  const handleNameChange = (val: string) => {
    setName(val);
    // Auto slugify
    setSlug(
      val
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)+/g, '')
    );
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;

    setCreating(true);
    setError(null);

    const { data, error } = await createWorkspace(supabase, {
      name,
      slug,
      description: description || undefined,
      owner_id: userId,
    });

    if (error) {
      setError(error.message);
      setCreating(false);
    } else if (data) {
      setWorkspaces((prev) => [...prev, data]);
      setName('');
      setSlug('');
      setDescription('');
      setCreating(false);
      // Navigate to the newly created workspace
      router.push(`/workspaces/${data.id}`);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/login');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background text-textprimary">
        <div className="flex min-h-screen items-center justify-center">
          <span className="text-sm text-textmuted/80 animate-pulse">Loading workspaces...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-textprimary">
      {/* Header */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-border/80 bg-background/92 px-6 py-4 backdrop-blur">
        <div className="flex items-center gap-2">
          <LayoutGrid className="h-5 w-5 text-textprimary" />
          <span className="text-sm font-semibold tracking-[-0.01em]">Prism Workspaces</span>
        </div>
        <button
          onClick={handleLogout}
          className="rounded-lg border border-border/80 bg-surface/70 px-3 py-2 text-xs text-textmuted transition-colors hover:border-border hover:text-textprimary active:scale-[0.98]"
        >
          Sign out
        </button>
      </header>

      <main className="mx-auto grid max-w-5xl gap-10 px-6 py-12 md:grid-cols-5">
        {/* Workspace List (col-span-3) */}
        <section className="md:col-span-3">
          <h2 className="text-lg font-semibold tracking-[-0.01em] text-textprimary">Your Workspaces</h2>
          <p className="mb-6 text-xs text-textmuted">Select a workspace to manage tasks, sprints, and epics</p>

          {workspaces.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border/80 bg-surface/30 p-10 text-center shadow-sm">
              <FolderOpen className="mx-auto mb-2 h-6 w-6 text-textmuted" />
              <p className="text-sm font-medium text-textprimary">No workspaces found</p>
              <p className="mt-1 text-xs text-textmuted">Create your first workspace using the form to get started.</p>
            </div>
          ) : (
            <div className="grid gap-3">
              {workspaces.map((ws) => (
                <Link
                  key={ws.id}
                  href={`/workspaces/${ws.id}`}
                  className="group flex items-center justify-between rounded-2xl border border-border/80 bg-surface/80 p-4 shadow-sm transition-all duration-150 hover:-translate-y-0.5 hover:border-pm/50 hover:shadow-md active:scale-[0.99]"
                >
                  <div>
                    <h3 className="text-sm font-semibold text-textprimary transition-colors group-hover:text-pm">
                      {ws.name}
                    </h3>
                    {ws.description && (
                      <p className="mt-1 line-clamp-1 text-xs text-textmuted">{ws.description}</p>
                    )}
                  </div>
                  <span className="text-sm text-textmuted transition-colors group-hover:text-textprimary">
                    →
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Create Workspace Form (col-span-2) */}
        <aside className="md:col-span-2">
          <div className="rounded-2xl border border-border/80 bg-surface/80 p-6 shadow-sm">
            <h3 className="mb-1 text-sm font-semibold text-textprimary">New Workspace</h3>
            <p className="mb-4 text-xs font-normal text-textmuted">Set up a workspace for your team</p>

            {error && (
              <div className="mb-4 rounded-lg border border-danger/20 bg-danger/10 p-3 text-xs text-danger">
                {error}
              </div>
            )}

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-[10px] font-semibold text-textmuted uppercase tracking-wider mb-1">
                  Workspace Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="Acme Corp"
                  required
                  className="h-9 w-full rounded-lg border border-border/80 bg-background px-3 text-xs text-textprimary placeholder-textmuted shadow-sm transition-colors focus:border-pm focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-textmuted uppercase tracking-wider mb-1">
                  Workspace Slug
                </label>
                <div className="relative flex items-center">
                  <input
                    type="text"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    placeholder="acme-corp"
                    required
                    className="h-9 w-full rounded-lg border border-border/80 bg-background px-3 text-xs text-textprimary placeholder-textmuted shadow-sm transition-colors focus:border-pm focus:outline-none"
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
                  placeholder="What does your company do?"
                  rows={3}
                  className="w-full resize-none rounded-lg border border-border/80 bg-background p-3 text-xs text-textprimary placeholder-textmuted shadow-sm transition-colors focus:border-pm focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={creating}
                className="flex h-9 w-full items-center justify-center rounded-lg bg-textprimary text-xs font-semibold text-background transition-all hover:bg-textprimary/90 disabled:opacity-50 active:scale-[0.98]"
              >
                {creating ? 'Creating...' : 'Create Workspace'}
              </button>
            </form>
          </div>
        </aside>
      </main>
    </div>
  );
}
