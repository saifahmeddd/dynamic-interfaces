'use client';

import { useEffect, useState, use } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import type { Task, TaskStatus, Project, WorkspaceMember } from '@/types/pm';
import { getTasks, updateTaskStatus } from '@/lib/pm/tasks';
import { getProject, getProjectMembers } from '@/lib/pm/projects';
import { PriorityIcon } from '@/components/pm/PriorityIcon';
import { UserAvatar } from '@/components/pm/UserAvatar';

interface BoardPageProps {
  params: Promise<{ workspaceId: string; projectId: string }>;
}

const COLUMNS: TaskStatus[] = ['backlog', 'todo', 'in_progress', 'in_review', 'done'];

const COLUMN_LABELS: Record<TaskStatus, string> = {
  backlog: 'Backlog',
  todo: 'Todo',
  in_progress: 'In Progress',
  in_review: 'In Review',
  done: 'Done',
  cancelled: 'Cancelled',
};

export default function KanbanBoardPage({ params }: BoardPageProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const resolvedParams = use(params);
  const workspaceId = resolvedParams.workspaceId;
  const projectId = resolvedParams.projectId;

  const [project, setProject] = useState<Project | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  const [loading, setLoading] = useState(true);

  const supabase = createClient();

  const loadTasks = async () => {
    const res = await getTasks(supabase, projectId);
    if (res.data) {
      setTasks(res.data);
    }
  };

  useEffect(() => {
    async function loadData() {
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

  // Reload tasks when the drawer search query changes
  useEffect(() => {
    loadTasks();
  }, [searchParams]);

  // Drag and Drop handlers
  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    e.dataTransfer.setData('text/plain', taskId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = async (e: React.DragEvent, newStatus: TaskStatus) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('text/plain');
    if (!taskId) return;

    // Optimistic UI update
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t))
    );

    const { error } = await updateTaskStatus(supabase, taskId, newStatus);
    if (error) {
      console.error('Failed to update task status:', error.message);
      // Revert status
      await loadTasks();
    }
  };

  const handleCardClick = (taskId: string) => {
    router.push(`?task=${taskId}`);
  };

  if (loading || !project) {
    return (
      <div className="p-8 text-center text-sm text-textmuted animate-pulse">
        Loading board...
      </div>
    );
  }

  return (
    <div className="px-8 py-6 h-full flex flex-col min-h-[calc(100vh-var(--topbar-height))]">
      {/* Header */}
      <div className="mb-6 shrink-0">
        <h1 className="text-lg font-bold tracking-tight text-textprimary">Kanban Board</h1>
        <p className="text-xs text-textmuted">Drag and drop cards to update status details</p>
      </div>

      {/* Board Columns container */}
      <div className="flex-1 flex gap-4 overflow-x-auto min-h-0 pb-4">
        {COLUMNS.map((col) => {
          const colTasks = tasks.filter((t) => t.status === col);

          return (
            <div
              key={col}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, col)}
              className="flex-1 min-w-[240px] flex flex-col bg-surface/10 border border-border rounded-xl max-h-[calc(100vh-170px)]"
            >
              {/* Column Header */}
              <div className="flex items-center justify-between p-3 border-b border-border shrink-0 bg-surface/30">
                <span className="text-xs font-semibold text-textprimary">{COLUMN_LABELS[col]}</span>
                <span className="text-[10px] text-textmuted font-mono bg-border/40 px-2 py-0.5 rounded-full">
                  {colTasks.length}
                </span>
              </div>

              {/* Cards list */}
              <div className="flex-1 overflow-y-auto p-2 space-y-2">
                {colTasks.map((task) => {
                  const displayId = `${project.identifier}-${task.sequence_number}`;

                  return (
                    <div
                      key={task.id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, task.id)}
                      onClick={() => handleCardClick(task.id)}
                      className="bg-surface border border-border rounded-lg p-3 hover:border-pm/60 hover:shadow-md cursor-grab active:cursor-grabbing transition-all select-none flex flex-col justify-between h-28"
                    >
                      <div>
                        {/* Upper info */}
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-[9px] font-mono text-textmuted bg-border/40 px-1.5 py-0.5 rounded uppercase">
                            {displayId}
                          </span>
                          <PriorityIcon priority={task.priority} size={11} />
                        </div>
                        {/* Title */}
                        <p className="text-xs text-textprimary font-medium line-clamp-2 leading-tight">
                          {task.title}
                        </p>
                      </div>

                      {/* Lower info */}
                      <div className="flex items-center justify-between mt-3 shrink-0">
                        {/* Date */}
                        {task.due_date ? (
                          <span className="text-[9px] text-textmuted font-mono">
                            {new Date(task.due_date).toLocaleDateString(undefined, {
                              month: 'short',
                              day: 'numeric',
                            })}
                          </span>
                        ) : (
                          <span className="text-[9px] text-textmuted/40 font-mono">—</span>
                        )}

                        {/* Assignee */}
                        {task.assignee_id ? (
                          <UserAvatar
                            name={members.find((m) => m.user_id === task.assignee_id)?.display_name || undefined}
                            userId={task.assignee_id}
                            size="xs"
                          />
                        ) : (
                          <div className="w-4.5 h-4.5 rounded-full border border-dashed border-border/60 flex items-center justify-center text-[9px] text-textmuted/50">
                            +
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}

                {colTasks.length === 0 && (
                  <div className="py-8 text-center text-[10px] text-textmuted border border-dashed border-border/30 rounded-lg">
                    Drop tasks here
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
