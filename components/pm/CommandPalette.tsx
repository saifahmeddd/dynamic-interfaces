'use client';

import { useEffect, useRef, useState } from 'react';

interface CommandPaletteAction {
  type: string;
  id?: string;
}

interface QuickAction {
  icon: string;
  label: string;
  shortcut?: string;
  action: CommandPaletteAction;
}

const QUICK_ACTIONS: QuickAction[] = [
  { icon: '⊕', label: 'Create Task',     shortcut: 'C',  action: { type: 'create-task' } },
  { icon: '⊞', label: 'Create Project',  shortcut: 'P',  action: { type: 'create-project' } },
  { icon: '⊟', label: 'Create Epic',     shortcut: 'E',  action: { type: 'create-epic' } },
  { icon: '◈', label: 'Go to Workspaces',              action: { type: 'goto-workspaces' } },
];

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onSelect: (action: CommandPaletteAction) => void;
  workspaceId?: string;
}

export function CommandPalette({ open, onClose, onSelect }: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const filtered = QUICK_ACTIONS.filter((a) =>
    a.label.toLowerCase().includes(query.toLowerCase())
  );

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelected(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowDown') setSelected((s) => Math.min(s + 1, filtered.length - 1));
      if (e.key === 'ArrowUp') setSelected((s) => Math.max(s - 1, 0));
      if (e.key === 'Enter' && filtered[selected]) {
        onSelect(filtered[selected].action);
        onClose();
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [open, filtered, selected, onClose, onSelect]);

  if (!open) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 500,
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        paddingTop: '15vh',
        background: 'rgba(0,0,0,0.5)',
        backdropFilter: 'blur(4px)',
      }}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 560,
          margin: '0 16px',
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          borderRadius: 12,
          overflow: 'hidden',
          animation: 'palette-in 160ms var(--ease-out) forwards',
        }}
      >
        <style>{`
          @keyframes palette-in {
            from { opacity: 0; transform: translateY(-8px) scale(0.98); }
            to   { opacity: 1; transform: translateY(0) scale(1); }
          }
        `}</style>

        {/* Search input */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '12px 16px',
            borderBottom: '1px solid var(--border)',
          }}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0, color: 'var(--textmuted)' }}>
            <circle cx="6.5" cy="6.5" r="4.5" stroke="currentColor" strokeWidth="1.5" />
            <path d="M10 10L14 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setSelected(0); }}
            placeholder="Search actions…"
            style={{
              flex: 1,
              background: 'none',
              border: 'none',
              outline: 'none',
              fontSize: 15,
              color: 'var(--textprimary)',
            }}
          />
          <kbd
            style={{
              fontSize: 11,
              color: 'var(--textmuted)',
              border: '1px solid var(--border)',
              borderRadius: 4,
              padding: '2px 5px',
            }}
          >
            ESC
          </kbd>
        </div>

        {/* Results */}
        <div style={{ padding: '6px' }}>
          {filtered.length === 0 ? (
            <p style={{ fontSize: 13, color: 'var(--textmuted)', padding: '10px 12px', margin: 0 }}>
              No results
            </p>
          ) : (
            filtered.map((item, i) => (
              <button
                key={item.label}
                type="button"
                onClick={() => { onSelect(item.action); onClose(); }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  width: '100%',
                  padding: '9px 12px',
                  fontSize: 14,
                  border: 'none',
                  borderRadius: 7,
                  background: i === selected ? 'var(--border)' : 'none',
                  color: 'var(--textprimary)',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
                onMouseEnter={() => setSelected(i)}
              >
                <span style={{ fontSize: 16, width: 20, textAlign: 'center' }}>{item.icon}</span>
                <span style={{ flex: 1 }}>{item.label}</span>
                {item.shortcut && (
                  <kbd
                    style={{
                      fontSize: 11,
                      color: 'var(--textmuted)',
                      border: '1px solid var(--border)',
                      borderRadius: 4,
                      padding: '1px 5px',
                    }}
                  >
                    {item.shortcut}
                  </kbd>
                )}
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
