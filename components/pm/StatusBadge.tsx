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
  const dotSize = size === 'sm' ? 6 : 8;
  const fontSize = size === 'sm' ? '11px' : '12px';

  return (
    <span
      style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize }}
      className="text-textmuted whitespace-nowrap"
    >
      <span
        style={{
          width: dotSize,
          height: dotSize,
          borderRadius: '50%',
          backgroundColor: config.color,
          flexShrink: 0,
        }}
      />
      {config.label}
    </span>
  );
}
