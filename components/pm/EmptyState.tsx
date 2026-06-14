'use client';

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: { label: string; onClick: () => void };
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '48px 24px',
        textAlign: 'center',
        gap: 12,
      }}
    >
      {icon && (
        <span style={{ color: 'var(--textmuted)', opacity: 0.5, marginBottom: 4 }}>
          {icon}
        </span>
      )}
      <p style={{ fontSize: 14, color: 'var(--textprimary)', fontWeight: 500, margin: 0 }}>
        {title}
      </p>
      {description && (
        <p style={{ fontSize: 13, color: 'var(--textmuted)', margin: 0, maxWidth: 320 }}>
          {description}
        </p>
      )}
      {action && (
        <button
          type="button"
          onClick={action.onClick}
          style={{
            marginTop: 4,
            padding: '6px 14px',
            fontSize: 13,
            border: '1px solid var(--border)',
            borderRadius: 6,
            background: 'var(--surface)',
            color: 'var(--textprimary)',
            cursor: 'pointer',
            transition: 'transform 160ms var(--ease-out)',
          }}
          onMouseDown={(e) => {
            (e.currentTarget as HTMLButtonElement).style.transform = 'scale(0.97)';
          }}
          onMouseUp={(e) => {
            (e.currentTarget as HTMLButtonElement).style.transform = 'scale(1)';
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLButtonElement).style.transform = 'scale(1)';
          }}
        >
          {action.label}
        </button>
      )}
    </div>
  );
}
