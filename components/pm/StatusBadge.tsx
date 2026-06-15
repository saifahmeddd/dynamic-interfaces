'use client';

import type { TaskStatus } from '@/types/pm';

const STATUS_CONFIG: Record<TaskStatus, { label: string; color: string }> = {
  backlog:     { label: 'Backlog',     color: 'var(--status-backlog)' },
  todo:        { label: 'Todo',        color: 'var(--status-todo)' },
  in_progress: { label: 'In Progress', color: 'var(--status-in-progress)' },
  in_review:   { label: 'In Review',   color: 'var(--status-in-review)' },
  done:        { label: 'Done',        color: 'var(--status-done)' },
  cancelled:   { label: 'Cancelled',   color: 'var(--status-cancelled)' },
};

interface StatusBadgeProps {
  status: TaskStatus;
  size?: 'sm' | 'md';
}

export function StatusBadge({ status, size = 'sm' }: StatusBadgeProps) {
  const config = STATUS_CONFIG[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap text-textmuted ${
        size === 'sm' ? 'text-[11px]' : 'text-xs'
      }`}
    >
      <span className={size === 'sm' ? 'h-1.5 w-1.5 shrink-0 rounded-full shadow-[0_0_0_3px_rgba(255,255,255,0.02)]' : 'h-2 w-2 shrink-0 rounded-full shadow-[0_0_0_3px_rgba(255,255,255,0.02)]'} style={{ backgroundColor: config.color }} />
      {config.label}
    </span>
  );
}
