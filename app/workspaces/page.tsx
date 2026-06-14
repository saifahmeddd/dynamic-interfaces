'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import type { Workspace } from '@/types/pm';
import { getWorkspacesForUser, createWorkspace } from '@/lib/pm/workspaces';
import Link from 'next/link';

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
      <div className="min-h-screen bg-background flex items-center justify-center">
        <span className="text-sm text-textmuted animate-pulse">Loading workspaces...</span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-textprimary">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-border">
        <div className="flex items-center gap-2">
          <span className="text-xl">◎</span>
          <span className="text-sm font-medium tracking-tight">Prism Workspaces</span>
        </div>
        <button
          onClick={handleLogout}
          className="text-xs text-textmuted hover:text-textprimary transition-colors"
        >
          Sign out
        </button>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-12 grid md:grid-cols-5 gap-12">
        {/* Workspace List (col-span-3) */}
        <div className="md:col-span-3">
          <h2 className="text-lg font-semibold text-textprimary mb-1">Your Workspaces</h2>
          <p className="text-xs text-textmuted mb-6">Select a workspace to manage tasks, sprints, and epics</p>

          {workspaces.length === 0 ? (
            <div className="border border-dashed border-border rounded-xl p-8 text-center bg-surface/30">
              <span className="text-2xl text-textmuted block mb-2">◈</span>
              <p className="text-sm font-medium text-textprimary">No workspaces found</p>
              <p className="text-xs text-textmuted mt-1">Create your first workspace using the form to get started.</p>
            </div>
          ) : (
            <div className="grid gap-3">
              {workspaces.map((ws) => (
                <Link
                  key={ws.id}
                  href={`/workspaces/${ws.id}`}
                  className="flex items-center justify-between p-4 bg-surface border border-border rounded-xl hover:border-pm/60 transition-all active:scale-[0.99] group"
                >
                  <div>
                    <h3 className="text-sm font-semibold text-textprimary group-hover:text-pm transition-colors">
                      {ws.name}
                    </h3>
                    {ws.description && (
                      <p className="text-xs text-textmuted mt-1 line-clamp-1">{ws.description}</p>
                    )}
                  </div>
                  <span className="text-textmuted group-hover:text-textprimary transition-colors text-sm">
                    →
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Create Workspace Form (col-span-2) */}
        <div className="md:col-span-2">
          <div className="bg-surface border border-border rounded-xl p-6">
            <h3 className="text-sm font-semibold text-textprimary mb-1">New Workspace</h3>
            <p className="text-xs text-textmuted mb-4 font-normal">Set up a workspace for your team</p>

            {error && (
              <div className="mb-4 text-xs bg-danger/10 border border-danger/20 text-danger rounded-lg p-3">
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
                  className="w-full h-8 px-3 rounded-lg border border-border bg-background text-xs text-textprimary placeholder-textmuted focus:border-pm focus:outline-none transition-colors"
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
                    className="w-full h-8 px-3 rounded-lg border border-border bg-background text-xs text-textprimary placeholder-textmuted focus:border-pm focus:outline-none transition-colors"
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
                  className="w-full p-3 rounded-lg border border-border bg-background text-xs text-textprimary placeholder-textmuted focus:border-pm focus:outline-none transition-colors resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={creating}
                className="w-full h-8 bg-textprimary hover:bg-textprimary/90 text-background text-xs font-semibold rounded-lg flex items-center justify-center transition-all disabled:opacity-50 active:scale-[0.98]"
              >
                {creating ? 'Creating...' : 'Create Workspace'}
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
