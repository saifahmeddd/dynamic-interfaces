'use client';

interface LabelPillProps {
  name: string;
  color: string;
  onRemove?: () => void;
  size?: 'sm' | 'md';
}

export function LabelPill({ name, color, onRemove, size = 'sm' }: LabelPillProps) {
  const fontSize = size === 'sm' ? 11 : 12;
  const py = size === 'sm' ? 2 : 3;
  const px = size === 'sm' ? 6 : 8;

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 4,
        fontSize,
        paddingTop: py,
        paddingBottom: py,
        paddingLeft: px,
        paddingRight: onRemove ? 4 : px,
        borderLeft: `3px solid ${color}`,
        backgroundColor: 'var(--surface)',
        borderTop: '1px solid var(--border)',
        borderRight: '1px solid var(--border)',
        borderBottom: '1px solid var(--border)',
        borderRadius: '0 3px 3px 0',
        color: 'var(--textprimary)',
        whiteSpace: 'nowrap',
      }}
    >
      {name}
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 14,
            height: 14,
            borderRadius: 2,
            border: 'none',
            background: 'none',
            color: 'var(--textmuted)',
            cursor: 'pointer',
            padding: 0,
            flexShrink: 0,
          }}
          aria-label={`Remove label ${name}`}
        >
          <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
            <path d="M2 2L8 8M8 2L2 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>
      )}
    </span>
  );
}
