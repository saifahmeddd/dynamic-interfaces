'use client';

import { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import type { Workspace, Project, Epic, EpicStatus, Task } from '@/types/pm';
import { getWorkspace } from '@/lib/pm/workspaces';
import { getProjects } from '@/lib/pm/projects';
import { getEpics, createEpic, updateEpic, deleteEpic } from '@/lib/pm/epics';
import { getTasks, updateTask } from '@/lib/pm/tasks';
import { Plus, Sparkles } from 'lucide-react';
import { PMSidebar } from '@/components/pm/layout/PMSidebar';
import { PMTopbar } from '@/components/pm/layout/PMTopbar';

interface EpicsPageProps {
  params: Promise<{ workspaceId: string; projectId: string }>;
}

export default function EpicsPage({ params }: EpicsPageProps) {
  const router = useRouter();
  const resolvedParams = use(params);
  const workspaceId = resolvedParams.workspaceId;
  const projectId = resolvedParams.projectId;

  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [epics, setEpics] = useState<Epic[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);

  // Epic Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [startDate, setStartDate] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [color, setColor] = useState('#8B5CF6');
  const [creating, setCreating] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const supabase = createClient();

  const loadEpicsAndTasks = async () => {
    const [epicsRes, tasksRes] = await Promise.all([
      getEpics(supabase, projectId),
      getTasks(supabase, projectId),
    ]);
    setEpics(epicsRes.data ?? []);
    setTasks(tasksRes.data ?? []);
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
        router.replace(`/workspaces/${workspaceId}`);
        return;
      }

      setWorkspace(wsRes.data);
      setProjects(projectsRes.data ?? []);
      await loadEpicsAndTasks();
      setLoading(false);
    }
    loadData();
  }, [workspaceId, projectId, router, supabase]);

  const handleCreateEpic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title) return;

    setCreating(true);
    setError(null);

    const { data, error } = await createEpic(supabase, {
      workspace_id: workspaceId,
      project_id: projectId,
      title,
      description: description || undefined,
      start_date: startDate || undefined,
      due_date: dueDate || undefined,
      color,
      status: 'backlog',
      owner_id: userId || undefined,
    });

    if (error) {
      setError(error.message);
      setCreating(false);
    } else if (data) {
      setTitle('');
      setDescription('');
      setStartDate('');
      setDueDate('');
      setColor('#8B5CF6');
      setShowModal(false);
      setCreating(false);
      await loadEpicsAndTasks();
    }
  };

  const handleStatusChange = async (epicId: string, nextStatus: EpicStatus) => {
    const { error } = await updateEpic(supabase, epicId, { status: nextStatus });
    if (error) {
      console.error(error.message);
    } else {
      await loadEpicsAndTasks();
    }
  };

  const handleDeleteEpic = async (epicId: string) => {
    const { error } = await deleteEpic(supabase, epicId);
    if (error) {
      console.error(error.message);
    } else {
      await loadEpicsAndTasks();
    }
  };

  const handleLinkToEpic = async (taskId: string, epicId: string | null) => {
    const { error } = await updateTask(supabase, taskId, { epic_id: epicId });
    if (error) {
      console.error(error.message);
    } else {
      await loadEpicsAndTasks();
    }
  };

  if (loading || !workspace) {
    return (
      <div className="p-8 text-center text-sm text-textmuted animate-pulse">
        Loading epics...
      </div>
    );
  }

  const unlinkedTasks = tasks.filter((t) => !t.epic_id);

  return (
    <div className="px-8 py-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-lg font-bold tracking-tight text-textprimary">Epics Milestones</h1>
          <p className="text-xs text-textmuted">Manage large feature groups and track completion rate</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="h-8 px-3 bg-textprimary hover:bg-textprimary/90 text-background text-xs font-semibold rounded-lg flex items-center justify-center transition-all active:scale-[0.98]"
        >
          <Plus className="mr-2 h-3.5 w-3.5" /> Create Epic
        </button>
      </div>

      <div className="grid lg:grid-cols-3 gap-8 items-start">
        {/* Epics Progress Cards (col-span-2) */}
        <div className="lg:col-span-2 space-y-4">
          {epics.length === 0 ? (
            <div className="border border-dashed border-border rounded-xl p-12 text-center bg-surface/30">
              <Sparkles className="mx-auto mb-2 h-6 w-6 text-textmuted" />
              <p className="text-sm font-semibold text-textprimary">No epics defined</p>
              <p className="text-xs text-textmuted mt-1 max-w-xs mx-auto">
                Create an epic feature milestone to link and track groups of tasks.
              </p>
            </div>
          ) : (
            epics.map((epic) => {
              const epicTasks = tasks.filter((t) => t.epic_id === epic.id);
              const completedTasks = epicTasks.filter((t) => t.status === 'done');
              const completionRate =
                epicTasks.length > 0
                  ? Math.round((completedTasks.length / epicTasks.length) * 100)
                  : 0;

              return (
                <div key={epic.id} className="bg-surface border border-border rounded-xl p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: epic.color }} />
                        <h3 className="text-sm font-semibold text-textprimary">{epic.title}</h3>
                        <span className="text-[10px] uppercase font-mono text-textmuted bg-border/40 px-1.5 py-0.5 rounded">
                          {epic.status}
                        </span>
                      </div>
                      {(epic.start_date || epic.due_date) && (
                        <p className="text-[10px] text-textmuted font-mono mt-1">
                          {epic.start_date ? new Date(epic.start_date).toLocaleDateString() : '—'} –{' '}
                          {epic.due_date ? new Date(epic.due_date).toLocaleDateString() : '—'}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        value={epic.status}
                        onChange={(e) => handleStatusChange(epic.id, e.target.value as EpicStatus)}
                        className="bg-background border border-border rounded px-2 py-1 text-[10px] text-textprimary focus:outline-none"
                      >
                        <option value="backlog">Backlog</option>
                        <option value="in_progress">In Progress</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                      <button
                        onClick={() => handleDeleteEpic(epic.id)}
                        className="text-[10px] text-danger hover:underline px-2"
                      >
                        Delete
                      </button>
                    </div>
                  </div>

                  {epic.description && (
                    <p className="text-xs text-textmuted mb-4 font-normal">{epic.description}</p>
                  )}

                  {/* Progress bar */}
                  <div className="mb-4">
                    <div className="flex items-center justify-between text-[10px] font-mono text-textmuted mb-1">
                      <span>Epic Progress</span>
                      <span>{completionRate}% ({completedTasks.length}/{epicTasks.length} tasks)</span>
                    </div>
                    <div className="w-full bg-background rounded-full h-1.5 overflow-hidden border border-border">
                      <div
                        className="h-full transition-all duration-300"
                        style={{ width: `${completionRate}%`, backgroundColor: epic.color }}
                      />
                    </div>
                  </div>

                  {/* Linked tasks */}
                  <div className="space-y-1 bg-background/50 rounded-lg p-2 max-h-40 overflow-y-auto border border-border/30">
                    <span className="text-[9px] uppercase font-bold text-textmuted tracking-wider block px-1.5 py-1">
                      Epic Tasks
                    </span>
                    {epicTasks.map((t) => (
                      <div
                        key={t.id}
                        className="flex items-center justify-between px-2 py-1 hover:bg-border/20 rounded text-xs"
                      >
                        <span
                          className="truncate max-w-[280px] hover:text-pm cursor-pointer font-medium"
                          onClick={() => router.push(`?task=${t.id}`)}
                        >
                          {t.title}
                        </span>
                        <button
                          onClick={() => handleLinkToEpic(t.id, null)}
                          className="text-[9px] text-textmuted hover:text-danger"
                        >
                          Unlink
                        </button>
                      </div>
                    ))}
                    {epicTasks.length === 0 && (
                      <p className="text-[10px] text-textmuted p-2 italic">No tasks assigned to this epic</p>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Epic Backlog Assigner Panel (col-span-1) */}
        <div className="lg:col-span-1 bg-surface border border-border rounded-xl p-5">
          <h3 className="text-sm font-semibold text-textprimary mb-1">Unlinked Tasks</h3>
          <p className="text-xs text-textmuted mb-4 font-normal">Link tasks to epic milestones</p>

          {unlinkedTasks.length === 0 ? (
            <p className="text-xs text-textmuted italic">All tasks linked to epics.</p>
          ) : (
            <div className="space-y-2 max-h-[480px] overflow-y-auto">
              {unlinkedTasks.map((task) => (
                <div
                  key={task.id}
                  className="bg-background border border-border rounded-lg p-3 flex flex-col justify-between gap-2 text-left"
                >
                  <p className="text-xs text-textprimary font-medium line-clamp-2 leading-tight">
                    {task.title}
                  </p>
                  <div className="flex items-center gap-1.5">
                    <select
                      onChange={(e) => {
                        if (e.target.value) handleLinkToEpic(task.id, e.target.value);
                      }}
                      className="bg-surface border border-border rounded px-1.5 py-0.5 text-[9px] text-textprimary focus:outline-none w-full"
                    >
                      <option value="">Move to epic...</option>
                      {epics.map((ep) => (
                        <option key={ep.id} value={ep.id}>
                          {ep.title}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Epic Creator Modal */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
          onClick={() => setShowModal(false)}
        >
          <div
            className="w-full max-w-md bg-surface border border-border rounded-xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-semibold text-textprimary mb-1">New Epic</h3>
            <p className="text-xs text-textmuted mb-4 font-normal">Group features under a milestone</p>

            {error && (
              <div className="mb-4 text-xs bg-danger/10 border border-danger/20 text-danger rounded-lg p-3">
                {error}
              </div>
            )}

            <form onSubmit={handleCreateEpic} className="space-y-4">
              <div>
                <label className="block text-[10px] font-semibold text-textmuted uppercase tracking-wider mb-1">
                  Epic Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Authentication Redesign"
                  required
                  className="w-full h-8 px-3 rounded-lg border border-border bg-background text-xs text-textprimary placeholder-textmuted focus:border-pm focus:outline-none transition-colors"
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-textmuted uppercase tracking-wider mb-1">
                  Description
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Details regarding this feature epic..."
                  rows={3}
                  className="w-full p-3 rounded-lg border border-border bg-background text-xs text-textprimary placeholder-textmuted focus:border-pm focus:outline-none transition-colors resize-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="col-span-2">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] font-semibold text-textmuted uppercase tracking-wider mb-1">
                        Start Date
                      </label>
                      <input
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="w-full h-8 px-2 rounded-lg border border-border bg-background text-xs text-textprimary focus:border-pm focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-textmuted uppercase tracking-wider mb-1">
                        Due Date
                      </label>
                      <input
                        type="date"
                        value={dueDate}
                        onChange={(e) => setDueDate(e.target.value)}
                        className="w-full h-8 px-2 rounded-lg border border-border bg-background text-xs text-textprimary focus:border-pm focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-semibold text-textmuted uppercase tracking-wider mb-1">
                    Epic Color
                  </label>
                  <input
                    type="color"
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    className="w-full h-8 rounded-lg border border-border bg-background cursor-pointer focus:outline-none p-0.5"
                  />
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
                  {creating ? 'Creating...' : 'Create Epic'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
