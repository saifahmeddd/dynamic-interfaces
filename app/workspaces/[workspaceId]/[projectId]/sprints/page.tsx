'use client';

import { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import type { Workspace, Project, Sprint, SprintStatus, Task } from '@/types/pm';
import { getWorkspace } from '@/lib/pm/workspaces';
import { getProjects } from '@/lib/pm/projects';
import { getSprints, createSprint, updateSprint, deleteSprint } from '@/lib/pm/sprints';
import { getTasks, updateTask } from '@/lib/pm/tasks';
import { TimerReset, Plus } from 'lucide-react';
import { PMSidebar } from '@/components/pm/layout/PMSidebar';
import { PMTopbar } from '@/components/pm/layout/PMTopbar';

interface SprintsPageProps {
  params: Promise<{ workspaceId: string; projectId: string }>;
}

export default function SprintsPage({ params }: SprintsPageProps) {
  const router = useRouter();
  const resolvedParams = use(params);
  const workspaceId = resolvedParams.workspaceId;
  const projectId = resolvedParams.projectId;

  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [sprints, setSprints] = useState<Sprint[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);

  // Form state
  const [name, setName] = useState('');
  const [goal, setGoal] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [creating, setCreating] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const supabase = createClient();

  const loadSprintsAndTasks = async () => {
    const [sprintsRes, tasksRes] = await Promise.all([
      getSprints(supabase, workspaceId, projectId),
      getTasks(supabase, projectId),
    ]);
    setSprints(sprintsRes.data ?? []);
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
      await loadSprintsAndTasks();
      setLoading(false);
    }
    loadData();
  }, [workspaceId, projectId, router, supabase]);

  const handleCreateSprint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !startDate || !endDate) return;

    setCreating(true);
    setError(null);

    const { data, error } = await createSprint(supabase, {
      workspace_id: workspaceId,
      project_id: projectId,
      name,
      goal: goal || null,
      start_date: startDate,
      end_date: endDate,
      status: 'planning',
      created_by: userId,
    });

    if (error) {
      setError(error.message);
      setCreating(false);
    } else if (data) {
      setName('');
      setGoal('');
      setStartDate('');
      setEndDate('');
      setShowModal(false);
      setCreating(false);
      await loadSprintsAndTasks();
    }
  };

  const handleStatusChange = async (sprintId: string, nextStatus: SprintStatus) => {
    const { error } = await updateSprint(supabase, sprintId, { status: nextStatus });
    if (error) {
      console.error(error.message);
    } else {
      await loadSprintsAndTasks();
    }
  };

  const handleDeleteSprint = async (sprintId: string) => {
    const { error } = await deleteSprint(supabase, sprintId);
    if (error) {
      console.error(error.message);
    } else {
      await loadSprintsAndTasks();
    }
  };

  const handleLinkToSprint = async (taskId: string, sprintId: string | null) => {
    const { error } = await updateTask(supabase, taskId, { sprint_id: sprintId });
    if (error) {
      console.error(error.message);
    } else {
      await loadSprintsAndTasks();
    }
  };

  if (loading || !workspace) {
    return (
      <div className="p-8 text-center text-sm text-textmuted animate-pulse">
        Loading sprints...
      </div>
    );
  }

  const backlogTasks = tasks.filter((t) => !t.sprint_id);

  return (
    <div className="px-8 py-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-lg font-bold tracking-tight text-textprimary">Sprint Schedules</h1>
          <p className="text-xs text-textmuted">Orchestrate and plan sprint milestones</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="h-8 px-3 bg-textprimary hover:bg-textprimary/90 text-background text-xs font-semibold rounded-lg flex items-center justify-center transition-all active:scale-[0.98]"
        >
          <Plus className="mr-2 h-3.5 w-3.5" /> Create Sprint
        </button>
      </div>

      <div className="grid lg:grid-cols-3 gap-8 items-start">
        {/* Sprints Timeline (col-span-2) */}
        <div className="lg:col-span-2 space-y-4">
          {sprints.length === 0 ? (
            <div className="border border-dashed border-border rounded-xl p-12 text-center bg-surface/30">
              <TimerReset className="mx-auto mb-2 h-6 w-6 text-textmuted" />
              <p className="text-sm font-semibold text-textprimary">No sprints scheduled</p>
              <p className="text-xs text-textmuted mt-1 max-w-xs mx-auto">
                Create a sprint cycle and plan dates to assign backlog issues.
              </p>
            </div>
          ) : (
            sprints.map((sprint) => {
              const sprintTasks = tasks.filter((t) => t.sprint_id === sprint.id);
              const completedTasks = sprintTasks.filter((t) => t.status === 'done');
              const completionRate =
                sprintTasks.length > 0
                  ? Math.round((completedTasks.length / sprintTasks.length) * 100)
                  : 0;

              return (
                <div key={sprint.id} className="bg-surface border border-border rounded-xl p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-semibold text-textprimary">{sprint.name}</h3>
                        <span className="text-[10px] uppercase font-mono text-textmuted bg-border/40 px-1.5 py-0.5 rounded">
                          {sprint.status}
                        </span>
                      </div>
                      <p className="text-[10px] text-textmuted font-mono mt-1">
                        {new Date(sprint.start_date).toLocaleDateString()} – {new Date(sprint.end_date).toLocaleDateString()}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        value={sprint.status}
                        onChange={(e) => handleStatusChange(sprint.id, e.target.value as SprintStatus)}
                        className="bg-background border border-border rounded px-2 py-1 text-[10px] text-textprimary focus:outline-none"
                      >
                        <option value="planning">Planning</option>
                        <option value="active">Active</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                      <button
                        onClick={() => handleDeleteSprint(sprint.id)}
                        className="text-[10px] text-danger hover:underline px-2"
                      >
                        Delete
                      </button>
                    </div>
                  </div>

                  {sprint.goal && (
                    <p className="text-xs text-textmuted mb-4 italic font-normal">&quot;{sprint.goal}&quot;</p>
                  )}

                  {/* Progress bar */}
                  <div className="mb-4">
                    <div className="flex items-center justify-between text-[10px] font-mono text-textmuted mb-1">
                      <span>Completion Progress</span>
                      <span>{completionRate}% ({completedTasks.length}/{sprintTasks.length} tasks)</span>
                    </div>
                    <div className="w-full bg-background rounded-full h-1.5 overflow-hidden border border-border">
                      <div
                        className="bg-pm h-full transition-all duration-300"
                        style={{ width: `${completionRate}%` }}
                      />
                    </div>
                  </div>

                  {/* Linked tasks */}
                  <div className="space-y-1 bg-background/50 rounded-lg p-2 max-h-40 overflow-y-auto border border-border/30">
                    <span className="text-[9px] uppercase font-bold text-textmuted tracking-wider block px-1.5 py-1">
                      Sprint Tasks
                    </span>
                    {sprintTasks.map((t) => (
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
                          onClick={() => handleLinkToSprint(t.id, null)}
                          className="text-[9px] text-textmuted hover:text-danger"
                        >
                          Unlink
                        </button>
                      </div>
                    ))}
                    {sprintTasks.length === 0 && (
                      <p className="text-[10px] text-textmuted p-2 italic">No tasks in this sprint</p>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Backlog Assigner Panel (col-span-1) */}
        <div className="lg:col-span-1 bg-surface border border-border rounded-xl p-5">
          <h3 className="text-sm font-semibold text-textprimary mb-1">Sprint Backlog</h3>
          <p className="text-xs text-textmuted mb-4">Assign un-sprinted tasks to active cycles</p>

          {backlogTasks.length === 0 ? (
            <p className="text-xs text-textmuted italic">No un-sprinted tasks remaining.</p>
          ) : (
            <div className="space-y-2 max-h-[480px] overflow-y-auto">
              {backlogTasks.map((task) => (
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
                        if (e.target.value) handleLinkToSprint(task.id, e.target.value);
                      }}
                      className="bg-surface border border-border rounded px-1.5 py-0.5 text-[9px] text-textprimary focus:outline-none w-full"
                    >
                      <option value="">Move to sprint...</option>
                      {sprints.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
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

      {/* Sprint Creator Modal */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
          onClick={() => setShowModal(false)}
        >
          <div
            className="w-full max-w-md bg-surface border border-border rounded-xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-semibold text-textprimary mb-1">New Sprint</h3>
            <p className="text-xs text-textmuted mb-4 font-normal">Define a new work cycle duration</p>

            {error && (
              <div className="mb-4 text-xs bg-danger/10 border border-danger/20 text-danger rounded-lg p-3">
                {error}
              </div>
            )}

            <form onSubmit={handleCreateSprint} className="space-y-4">
              <div>
                <label className="block text-[10px] font-semibold text-textmuted uppercase tracking-wider mb-1">
                  Sprint Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Sprint 1"
                  required
                  className="w-full h-8 px-3 rounded-lg border border-border bg-background text-xs text-textprimary placeholder-textmuted focus:border-pm focus:outline-none transition-colors"
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-textmuted uppercase tracking-wider mb-1">
                  Sprint Goal
                </label>
                <input
                  type="text"
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                  placeholder="Add payment gateway integrations"
                  className="w-full h-8 px-3 rounded-lg border border-border bg-background text-xs text-textprimary placeholder-textmuted focus:border-pm focus:outline-none transition-colors"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-semibold text-textmuted uppercase tracking-wider mb-1">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    required
                    className="w-full h-8 px-3 rounded-lg border border-border bg-background text-xs text-textprimary focus:border-pm focus:outline-none transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-semibold text-textmuted uppercase tracking-wider mb-1">
                    End Date
                  </label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    required
                    className="w-full h-8 px-3 rounded-lg border border-border bg-background text-xs text-textprimary focus:border-pm focus:outline-none transition-colors"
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
                  {creating ? 'Creating...' : 'Create Sprint'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
