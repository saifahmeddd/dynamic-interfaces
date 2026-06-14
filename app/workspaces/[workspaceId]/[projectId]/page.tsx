'use client';

import { useEffect, useState, use } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import type { Task, TaskStatus, TaskPriority, Project, WorkspaceMember } from '@/types/pm';
import { getTasks, createTask, updateTaskStatus } from '@/lib/pm/tasks';
import { getProject, getProjectMembers } from '@/lib/pm/projects';
import { StatusBadge } from '@/components/pm/StatusBadge';
import { PriorityIcon } from '@/components/pm/PriorityIcon';
import { UserAvatar } from '@/components/pm/UserAvatar';
import { getEpics } from '@/lib/pm/epics';
import { getSprints } from '@/lib/pm/sprints';

interface ProjectTasksPageProps {
  params: Promise<{ workspaceId: string; projectId: string }>;
}

const STATUS_GROUPS: TaskStatus[] = ['backlog', 'todo', 'in_progress', 'in_review', 'done', 'cancelled'];

const STATUS_LABELS: Record<TaskStatus, string> = {
  backlog: 'Backlog',
  todo: 'Todo',
  in_progress: 'In Progress',
  in_review: 'In Review',
  done: 'Done',
  cancelled: 'Cancelled',
};

export default function ProjectTasksPage({ params }: ProjectTasksPageProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const resolvedParams = use(params);
  const workspaceId = resolvedParams.workspaceId;
  const projectId = resolvedParams.projectId;

  const [project, setProject] = useState<Project | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);

  // Quick Task Create State
  const [quickTitle, setQuickTitle] = useState('');
  const [creating, setCreating] = useState(false);

  // Filtering State
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [assigneeFilter, setAssigneeFilter] = useState<string>('all');

  // Collapsed Groups State
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  const supabase = createClient();

  const loadTasks = async () => {
    const res = await getTasks(supabase, projectId);
    if (res.data) {
      setTasks(res.data);
    }
  };

  useEffect(() => {
    async function loadData() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.replace('/login');
        return;
      }
      setUserId(user.id);

      const [projRes, membersRes] = await Promise.all([
        getProject(supabase, projectId),
        getProjectMembers(supabase, projectId),
      ]);

      if (projRes.error || !projRes.data) {
        router.replace(`/workspaces/${workspaceId}`);
        return;
      }

      setProject(projRes.data);

      let enrichedMembers = membersRes.data ?? [];
      try {
        const wsRes = await fetch(`/api/workspaces/${workspaceId}/members`);
        const wsBody = await wsRes.json();
        const wsMems = wsBody.data ?? [];
        enrichedMembers = (membersRes.data ?? []).map((pm: any) => {
          const match = wsMems.find((wm: any) => wm.user_id === pm.user_id);
          return {
            ...pm,
            display_name: match ? (match.display_name || match.email.split('@')[0]) : pm.user_id.slice(0, 8),
            email: match?.email || '',
          };
        });
      } catch (err) {
        console.error('Failed to load workspace members for enrichment:', err);
      }

      setMembers(enrichedMembers);
      const tasksRes = await getTasks(supabase, projectId);
      if (tasksRes.data) setTasks(tasksRes.data);

      setLoading(false);
    }
    loadData();
  }, [workspaceId, projectId, router, supabase]);

  // Refresh when URL changes (like drawer close)
  useEffect(() => {
    loadTasks();
  }, [searchParams]);

  const handleQuickCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim() || !userId || !project) return;

    setCreating(true);
    const { data, error } = await createTask(supabase, {
      workspace_id: workspaceId,
      project_id: projectId,
      title: quickTitle.trim(),
      status: 'todo',
      priority: 'none',
      reporter_id: userId,
    });

    if (error) {
      console.error('Task creation failed:', error.message);
    } else if (data) {
      setQuickTitle('');
      await loadTasks();
      // Optimistically open details drawer for the new task
      router.push(`?task=${data.id}`);
    }
    setCreating(false);
  };

  const handleRowClick = (taskId: string) => {
    router.push(`?task=${taskId}`);
  };

  const toggleGroupCollapse = (group: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [group]: !prev[group] }));
  };

  if (loading || !project) {
    return (
      <div className="p-8 text-center text-sm text-textmuted animate-pulse">
        Loading tasks...
      </div>
    );
  }

  // Apply filters
  const filteredTasks = tasks.filter((t) => {
    if (statusFilter !== 'all' && t.status !== statusFilter) return false;
    if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
    if (assigneeFilter !== 'all') {
      if (assigneeFilter === 'unassigned' && t.assignee_id !== null) return false;
      if (assigneeFilter !== 'unassigned' && t.assignee_id !== assigneeFilter) return false;
    }
    return true;
  });

  return (
    <div className="px-8 py-6">
      {/* Header and filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-lg font-bold tracking-tight text-textprimary">Tasks</h1>
          <p className="text-xs text-textmuted">Manage and track items for {project.name}</p>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-8 px-2 rounded-lg border border-border bg-surface text-xs text-textprimary focus:border-pm focus:outline-none transition-colors"
          >
            <option value="all">All Statuses</option>
            {STATUS_GROUPS.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>

          {/* Priority Filter */}
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="h-8 px-2 rounded-lg border border-border bg-surface text-xs text-textprimary focus:border-pm focus:outline-none transition-colors"
          >
            <option value="all">All Priorities</option>
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
            <option value="none">No Priority</option>
          </select>

          {/* Assignee Filter */}
          <select
            value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.target.value)}
            className="h-8 px-2 rounded-lg border border-border bg-surface text-xs text-textprimary focus:border-pm focus:outline-none transition-colors"
          >
            <option value="all">All Assignees</option>
            <option value="unassigned">Unassigned</option>
            {members.map((member) => (
              <option key={member.user_id} value={member.user_id}>
                {member.display_name || member.user_id.slice(0, 8)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Quick Task Creator */}
      <form onSubmit={handleQuickCreate} className="mb-6">
        <input
          type="text"
          value={quickTitle}
          onChange={(e) => setQuickTitle(e.target.value)}
          placeholder="+ Create new task... (press Enter)"
          disabled={creating}
          className="w-full h-9 px-4 rounded-xl border border-border bg-surface text-xs text-textprimary placeholder-textmuted focus:border-pm focus:outline-none transition-colors font-normal"
        />
      </form>

      {/* Grouped Task List */}
      <div className="space-y-4">
        {STATUS_GROUPS.map((status) => {
          const groupTasks = filteredTasks.filter((t) => t.status === status);
          if (groupTasks.length === 0 && statusFilter !== 'all' && statusFilter !== status) {
            return null; // hide empty columns if filtered specifically, or hide empty groups if not todo/in-progress
          }
          if (groupTasks.length === 0 && status !== 'todo' && status !== 'in_progress') {
            return null; // show empty Todo and In Progress headers by default, hide others if empty
          }

          const isCollapsed = !!collapsedGroups[status];

          return (
            <div key={status} className="border border-border rounded-xl bg-surface/20 overflow-hidden">
              {/* Header */}
              <div
                onClick={() => toggleGroupCollapse(status)}
                className="flex items-center justify-between px-4 py-3 bg-surface border-b border-border cursor-pointer select-none"
              >
                <div className="flex items-center gap-2">
                  <span className={`text-[10px] text-textmuted transform transition-transform ${isCollapsed ? '-rotate-90' : ''}`}>
                    ▼
                  </span>
                  <StatusBadge status={status} size="sm" />
                  <span className="font-mono text-[10px] text-textmuted bg-border/40 px-1.5 py-0.5 rounded">
                    {groupTasks.length}
                  </span>
                </div>
              </div>

              {/* Rows */}
              {!isCollapsed && (
                <div className="divide-y divide-border">
                  {groupTasks.length === 0 ? (
                    <div className="p-4 text-center text-xs text-textmuted font-normal">
                      No tasks in this group
                    </div>
                  ) : (
                    groupTasks.map((task) => {
                      const displayId = `${project.identifier}-${task.sequence_number}`;

                      return (
                        <div
                          key={task.id}
                          onClick={() => handleRowClick(task.id)}
                          className="flex items-center justify-between p-3 hover:bg-border/20 transition-all cursor-pointer group active:bg-border/30"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {/* Priority Icon */}
                            <div className="shrink-0">
                              <PriorityIcon priority={task.priority} size={13} />
                            </div>

                            {/* Task ID */}
                            <span className="font-mono text-[10px] text-textmuted shrink-0 w-16">
                              {displayId}
                            </span>

                            {/* Task Title */}
                            <span className="text-xs text-textprimary group-hover:text-pm transition-colors font-medium truncate max-w-md">
                              {task.title}
                            </span>
                          </div>

                          {/* Right side metadata */}
                          <div className="flex items-center gap-4 shrink-0">
                            {/* Due Date */}
                            {task.due_date && (
                              <span className="text-[10px] text-textmuted font-mono bg-border/25 px-1.5 py-0.5 rounded">
                                {new Date(task.due_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                              </span>
                            )}

                            {/* Assignee Avatar */}
                            {task.assignee_id ? (
                              <UserAvatar
                                name={members.find((m) => m.user_id === task.assignee_id)?.display_name || undefined}
                                userId={task.assignee_id}
                                size="xs"
                              />
                            ) : (
                              <div className="w-5 h-5 rounded-full border border-dashed border-border flex items-center justify-center text-[10px] text-textmuted">
                                +
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
