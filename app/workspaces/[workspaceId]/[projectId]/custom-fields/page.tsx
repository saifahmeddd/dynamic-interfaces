'use client';

import { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import type { Workspace, Project, CustomField, CustomFieldType } from '@/types/pm';
import { getWorkspace } from '@/lib/pm/workspaces';
import { getProject } from '@/lib/pm/projects';
import {
  getCustomFields,
  createCustomField,
  updateCustomField,
  deleteCustomField,
} from '@/lib/pm/custom-fields';

interface CustomFieldsPageProps {
  params: Promise<{ workspaceId: string; projectId: string }>;
}

const FIELD_TYPES: { value: CustomFieldType; label: string }[] = [
  { value: 'text', label: 'Text' },
  { value: 'number', label: 'Number' },
  { value: 'date', label: 'Date' },
  { value: 'checkbox', label: 'Checkbox' },
  { value: 'select', label: 'Single Select' },
  { value: 'multi_select', label: 'Multi Select' },
  { value: 'url', label: 'URL' },
  { value: 'email', label: 'Email' },
  { value: 'phone', label: 'Phone' },
  { value: 'currency', label: 'Currency' },
  { value: 'rating', label: 'Rating (1-5)' },
];

export default function CustomFieldsPage({ params }: CustomFieldsPageProps) {
  const router = useRouter();
  const resolvedParams = use(params);
  const workspaceId = resolvedParams.workspaceId;
  const projectId = resolvedParams.projectId;

  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [project, setProject] = useState<Project | null>(null);
  const [customFields, setCustomFields] = useState<CustomField[]>([]);
  const [loading, setLoading] = useState(true);

  // Form State
  const [name, setName] = useState('');
  const [fieldType, setFieldType] = useState<CustomFieldType>('text');
  const [optionsText, setOptionsText] = useState(''); // New line separated
  const [isRequired, setIsRequired] = useState(false);
  const [position, setPosition] = useState(0);
  const [editingFieldId, setEditingFieldId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const supabase = createClient();

  const loadFields = async () => {
    const res = await getCustomFields(supabase, workspaceId, projectId);
    setCustomFields(res.data ?? []);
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
      await loadFields();
      setLoading(false);
    }
    loadData();
  }, [workspaceId, projectId, router, supabase]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setSaving(true);
    setError(null);

    // Parse options list
    const options = optionsText
      .split('\n')
      .map((opt) => opt.trim())
      .filter((opt) => opt.length > 0);

    try {
      if (editingFieldId) {
        const { error: err } = await updateCustomField(supabase, editingFieldId, {
          name: name.trim(),
          options: ['select', 'multi_select'].includes(fieldType) ? options : [],
          is_required: isRequired,
          position,
        });
        if (err) throw err;
        setEditingFieldId(null);
      } else {
        const { error: err } = await createCustomField(supabase, {
          workspace_id: workspaceId,
          project_id: projectId,
          name: name.trim(),
          field_type: fieldType,
          options: ['select', 'multi_select'].includes(fieldType) ? options : [],
          is_required: isRequired,
          position,
        });
        if (err) throw err;
      }

      setName('');
      setFieldType('text');
      setOptionsText('');
      setIsRequired(false);
      setPosition(0);
      await loadFields();
    } catch (err: any) {
      setError(err.message || 'An error occurred while saving the custom field.');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (field: CustomField) => {
    setEditingFieldId(field.id);
    setName(field.name);
    setFieldType(field.field_type);
    setIsRequired(field.is_required);
    setPosition(field.position ?? 0);
    if (field.options && Array.isArray(field.options)) {
      setOptionsText(field.options.join('\n'));
    } else {
      setOptionsText('');
    }
  };

  const handleCancelEdit = () => {
    setEditingFieldId(null);
    setName('');
    setFieldType('text');
    setOptionsText('');
    setIsRequired(false);
    setPosition(0);
  };

  const handleDelete = async (fieldId: string) => {
    if (!confirm('Are you sure you want to delete this custom field? All data in tasks will be removed.')) return;
    const { error: err } = await deleteCustomField(supabase, fieldId);
    if (err) {
      console.error(err.message);
    } else {
      if (editingFieldId === fieldId) {
        handleCancelEdit();
      }
      await loadFields();
    }
  };

  if (loading || !workspace || !project) {
    return (
      <div className="p-8 text-center text-sm text-textmuted animate-pulse">
        Loading custom fields...
      </div>
    );
  }

  const isSelectType = ['select', 'multi_select'].includes(fieldType);

  return (
    <div className="px-8 py-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-lg font-bold tracking-tight text-textprimary">Custom Fields Builder</h1>
        <p className="text-xs text-textmuted mt-1">
          Add and manage custom attributes for this project's tasks
        </p>
      </div>

      <div className="grid md:grid-cols-3 gap-8 items-start">
        {/* Left Side: Fields List */}
        <div className="md:col-span-2 space-y-3">
          <div className="bg-surface border border-border rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-border bg-surface/30">
              <h2 className="text-xs font-semibold text-textprimary uppercase tracking-wider">
                Current Attributes ({customFields.length})
              </h2>
            </div>

            <div className="divide-y divide-border">
              {customFields.map((field) => (
                <div
                  key={field.id}
                  className="flex items-start justify-between px-4 py-3.5 hover:bg-surface/50 transition-colors"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-textprimary">{field.name}</span>
                      <span className="text-[9px] uppercase font-mono text-textmuted bg-border/40 px-1.5 py-0.5 rounded">
                        {FIELD_TYPES.find((t) => t.value === field.field_type)?.label || field.field_type}
                      </span>
                      {field.is_required && (
                        <span className="text-[9px] text-danger font-semibold bg-danger/10 px-1.5 py-0.5 rounded">
                          Required
                        </span>
                      )}
                    </div>
                    {['select', 'multi_select'].includes(field.field_type) && field.options && (
                      <p className="text-[10px] text-textmuted">
                        Options:{' '}
                        {Array.isArray(field.options) ? field.options.join(', ') : 'None'}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => handleEdit(field)}
                      className="text-[10px] text-textmuted hover:text-textprimary hover:underline transition-colors"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(field.id)}
                      className="text-[10px] text-danger hover:underline transition-colors"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}

              {customFields.length === 0 && (
                <div className="p-8 text-center text-xs text-textmuted">
                  No custom attributes configured. Configure attributes to track unique metrics.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Side: Form */}
        <div className="bg-surface border border-border rounded-xl p-5 space-y-4">
          <div>
            <h3 className="text-xs font-semibold text-textprimary uppercase tracking-wider">
              {editingFieldId ? 'Edit Attribute' : 'New Attribute'}
            </h3>
            <p className="text-[10px] text-textmuted mt-0.5">
              {editingFieldId ? 'Modify configuration options' : 'Build a custom data field'}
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
                Attribute Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Story Points, Cost, Target Date"
                required
                className="w-full h-8 px-3 rounded-lg border border-border bg-background text-xs text-textprimary placeholder-textmuted focus:border-pm focus:outline-none transition-colors"
              />
            </div>

            <div>
              <label className="block text-[10px] font-semibold text-textmuted uppercase tracking-wider mb-1">
                Field Type
              </label>
              <select
                value={fieldType}
                onChange={(e) => setFieldType(e.target.value as CustomFieldType)}
                disabled={!!editingFieldId}
                className="w-full h-8 px-2 rounded-lg border border-border bg-background text-xs text-textprimary focus:border-pm focus:outline-none transition-colors disabled:opacity-50"
              >
                {FIELD_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            {isSelectType && (
              <div>
                <label className="block text-[10px] font-semibold text-textmuted uppercase tracking-wider mb-1">
                  Options List
                </label>
                <textarea
                  value={optionsText}
                  onChange={(e) => setOptionsText(e.target.value)}
                  placeholder="Option A&#10;Option B&#10;Option C"
                  rows={4}
                  required={isSelectType}
                  className="w-full p-2.5 rounded-lg border border-border bg-background text-xs text-textprimary placeholder-textmuted focus:border-pm focus:outline-none resize-none font-sans"
                />
                <span className="text-[9px] text-textmuted mt-1 block">
                  Write each selectable option on a new line.
                </span>
              </div>
            )}

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="isRequired"
                checked={isRequired}
                onChange={(e) => setIsRequired(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-border bg-background text-pm focus:ring-pm"
              />
              <label htmlFor="isRequired" className="text-xs text-textprimary font-medium cursor-pointer">
                Require value for tasks
              </label>
            </div>

            <div>
              <label className="block text-[10px] font-semibold text-textmuted uppercase tracking-wider mb-1">
                Display Order Position
              </label>
              <input
                type="number"
                value={position}
                onChange={(e) => setPosition(Number(e.target.value))}
                min={0}
                required
                className="w-full h-8 px-3 rounded-lg border border-border bg-background text-xs text-textprimary focus:border-pm focus:outline-none transition-colors"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/50">
              {editingFieldId && (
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
                  : editingFieldId
                  ? 'Update Attribute'
                  : 'Add Attribute'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
