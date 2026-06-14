'use client';

import type { TaskPriority } from '@/types/pm';

const PRIORITY_CONFIG: Record<TaskPriority, { color: string; label: string }> = {
  urgent: { color: 'var(--priority-urgent)', label: 'Urgent' },
  high:   { color: 'var(--priority-high)',   label: 'High' },
  medium: { color: 'var(--priority-medium)', label: 'Medium' },
  low:    { color: 'var(--priority-low)',    label: 'Low' },
  none:   { color: 'var(--priority-none)',   label: 'No priority' },
};

interface PriorityIconProps {
  priority: TaskPriority;
  size?: number;
  showLabel?: boolean;
}

export function PriorityIcon({ priority, size = 14, showLabel = false }: PriorityIconProps) {
  const config = PRIORITY_CONFIG[priority];

  const icon = (() => {
    switch (priority) {
      case 'urgent':
        return (
          <svg width={size} height={size} viewBox="0 0 14 14" fill="none">
            <path d="M7 1L7 8" stroke={config.color} strokeWidth="2" strokeLinecap="round" />
            <path d="M7 11L7 13" stroke={config.color} strokeWidth="2" strokeLinecap="round" />
          </svg>
        );
      case 'high':
        return (
          <svg width={size} height={size} viewBox="0 0 14 14" fill="none">
            <path d="M3 10L7 5L11 10" stroke={config.color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        );
      case 'medium':
        return (
          <svg width={size} height={size} viewBox="0 0 14 14" fill="none">
            <rect x="2" y="5" width="10" height="1.5" rx="0.75" fill={config.color} />
            <rect x="2" y="8" width="10" height="1.5" rx="0.75" fill={config.color} />
          </svg>
        );
      case 'low':
        return (
          <svg width={size} height={size} viewBox="0 0 14 14" fill="none">
            <path d="M3 5L7 9L11 5" stroke={config.color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        );
      case 'none':
        return (
          <svg width={size} height={size} viewBox="0 0 14 14" fill="none">
            <circle cx="7" cy="7" r="4" stroke={config.color} strokeWidth="1.5" />
          </svg>
        );
    }
  })();

  if (!showLabel) return icon;

  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12 }}>
      {icon}
      <span style={{ color: config.color }}>{config.label}</span>
    </span>
  );
}
