'use client';

import { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import type { Workspace, Project, Label } from '@/types/pm';
import { getWorkspace } from '@/lib/pm/workspaces';
import { getProject } from '@/lib/pm/projects';
import { getLabels, createLabel, updateLabel, deleteLabel } from '@/lib/pm/labels';

interface LabelsPageProps {
  params: Promise<{ workspaceId: string; projectId: string }>;
}

const PRESET_COLORS = [
  '#64748B', // Slate
  '#EF4444', // Red
  '#F97316', // Orange
  '#F59E0B', // Amber
  '#10B981', // Green
  '#3B82F6', // Blue
  '#6366F1', // Indigo
  '#8B5CF6', // Violet
  '#EC4899', // Pink
  '#14B8A6', // Teal
];

export default function LabelsPage({ params }: LabelsPageProps) {
  const router = useRouter();
  const resolvedParams = use(params);
  const workspaceId = resolvedParams.workspaceId;
  const projectId = resolvedParams.projectId;

  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [project, setProject] = useState<Project | null>(null);
  const [labels, setLabels] = useState<Label[]>([]);
  const [loading, setLoading] = useState(true);

  // Form State
  const [name, setName] = useState('');
  const [color, setColor] = useState(PRESET_COLORS[0]);
  const [editingLabelId, setEditingLabelId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const supabase = createClient();

  const loadLabels = async () => {
    const res = await getLabels(supabase, workspaceId, projectId);
    setLabels(res.data ?? []);
  };

  useEffect(() => {
    async function loadData() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.replace('/login');
        return;
      }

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
      await loadLabels();
      setLoading(false);
    }
    loadData();
  }, [workspaceId, projectId, router, supabase]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setSaving(true);
    setError(null);

    try {
      if (editingLabelId) {
        const { error: err } = await updateLabel(supabase, editingLabelId, {
          name: name.trim(),
          color,
        });
        if (err) throw err;
        setEditingLabelId(null);
      } else {
        const { error: err } = await createLabel(supabase, {
          workspace_id: workspaceId,
          project_id: projectId,
          name: name.trim(),
          color,
        });
        if (err) throw err;
      }

      setName('');
      setColor(PRESET_COLORS[0]);
      await loadLabels();
    } catch (err: any) {
      setError(err.message || 'An error occurred while saving the label.');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (label: Label) => {
    setEditingLabelId(label.id);
    setName(label.name);
    setColor(label.color);
  };

  const handleCancelEdit = () => {
    setEditingLabelId(null);
    setName('');
    setColor(PRESET_COLORS[0]);
  };

  const handleDelete = async (labelId: string) => {
    if (!confirm('Are you sure you want to delete this label?')) return;
    const { error: err } = await deleteLabel(supabase, labelId);
    if (err) {
      console.error(err.message);
    } else {
      if (editingLabelId === labelId) {
        handleCancelEdit();
      }
      await loadLabels();
    }
  };

  if (loading || !workspace || !project) {
    return (
      <div className="p-8 text-center text-sm text-textmuted animate-pulse">
        Loading labels...
      </div>
    );
  }

  return (
    <div className="px-8 py-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-lg font-bold tracking-tight text-textprimary">Labels Directory</h1>
        <p className="text-xs text-textmuted mt-1">Manage project labels to tag and categorize tasks</p>
      </div>

      <div className="grid md:grid-cols-3 gap-8 items-start">
        {/* Left Side: Labels List (2 cols) */}
        <div className="md:col-span-2 space-y-3">
          <div className="bg-surface border border-border rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-border bg-surface/30">
              <h2 className="text-xs font-semibold text-textprimary uppercase tracking-wider">
                Current Labels ({labels.length})
              </h2>
            </div>

            <div className="divide-y divide-border">
              {labels.map((label) => (
                <div
                  key={label.id}
                  className="flex items-center justify-between px-4 py-3 hover:bg-surface/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className="w-3.5 h-3.5 rounded border border-white/10 shrink-0"
                      style={{ backgroundColor: label.color }}
                    />
                    <span className="text-xs font-medium text-textprimary">{label.name}</span>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => handleEdit(label)}
                      className="text-[10px] text-textmuted hover:text-textprimary hover:underline transition-colors"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(label.id)}
                      className="text-[10px] text-danger hover:underline transition-colors"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}

              {labels.length === 0 && (
                <div className="p-8 text-center text-xs text-textmuted">
                  No labels configured for this project yet. Use the form to add one.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Side: Form (1 col) */}
        <div className="bg-surface border border-border rounded-xl p-5 space-y-4">
          <div>
            <h3 className="text-xs font-semibold text-textprimary uppercase tracking-wider">
              {editingLabelId ? 'Edit Label' : 'Create Label'}
            </h3>
            <p className="text-[10px] text-textmuted mt-0.5">
              {editingLabelId ? 'Modify existing label details' : 'Add a new label category'}
            </p>
          </div>

          {error && (
            <div className="text-[10px] bg-danger/10 border border-danger/20 text-danger rounded-lg p-2.5">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-[10px] font-semibold text-textmuted uppercase tracking-wider mb-1">
                Label Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. bug, feature, refactor"
                required
                className="w-full h-8 px-3 rounded-lg border border-border bg-background text-xs text-textprimary placeholder-textmuted focus:border-pm focus:outline-none transition-colors"
              />
            </div>

            <div>
              <label className="block text-[10px] font-semibold text-textmuted uppercase tracking-wider mb-2">
                Color
              </label>
              {/* Preset Grids */}
              <div className="grid grid-cols-5 gap-2 mb-3">
                {PRESET_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className={`h-6 rounded border transition-all ${
                      color === c
                        ? 'border-white scale-105 shadow-sm'
                        : 'border-white/10 hover:border-white/30'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>

              {/* Custom hex selector */}
              <div className="flex gap-2">
                <input
                  type="color"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="h-8 w-10 bg-background border border-border rounded-lg cursor-pointer p-0.5"
                />
                <input
                  type="text"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  placeholder="#FFFFFF"
                  required
                  pattern="^#([A-Fa-f0-9]{6})$"
                  className="flex-1 h-8 px-3 rounded-lg border border-border bg-background text-xs text-textprimary placeholder-textmuted focus:border-pm focus:outline-none transition-colors font-mono"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/50">
              {editingLabelId && (
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="h-8 px-3 border border-border hover:bg-border/30 text-textprimary text-xs font-semibold rounded-lg transition-colors"
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                disabled={saving}
                className="h-8 px-3 bg-textprimary hover:bg-textprimary/90 text-background text-xs font-semibold rounded-lg flex items-center justify-center transition-all disabled:opacity-50 active:scale-[0.98]"
              >
                {saving
                  ? 'Saving...'
                  : editingLabelId
                  ? 'Update Label'
                  : 'Create Label'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
