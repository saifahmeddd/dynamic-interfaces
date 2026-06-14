'use client';

import { useEffect, useRef, useState } from 'react';

type MenuItem =
  | {
      label: string;
      onClick: () => void;
      icon?: React.ReactNode;
      destructive?: boolean;
      disabled?: boolean;
    }
  | 'separator';

interface ContextMenuProps {
  trigger: React.ReactNode;
  items: MenuItem[];
}

export function ContextMenu({ trigger, items }: ContextMenuProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const keyHandler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    document.addEventListener('keydown', keyHandler);
    return () => {
      document.removeEventListener('mousedown', handler);
      document.removeEventListener('keydown', keyHandler);
    };
  }, [open]);

  return (
    <div ref={containerRef} style={{ position: 'relative', display: 'inline-flex' }}>
      <span
        role="button"
        tabIndex={0}
        onClick={() => setOpen((v) => !v)}
        onKeyDown={(e) => e.key === 'Enter' && setOpen((v) => !v)}
        style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center' }}
      >
        {trigger}
      </span>

      {open && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 4px)',
            right: 0,
            zIndex: 200,
            minWidth: 160,
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 8,
            padding: '4px',
            animation: 'ctx-in 140ms var(--ease-out) forwards',
          }}
        >
          <style>{`
            @keyframes ctx-in {
              from { opacity: 0; transform: translateY(-4px); }
              to   { opacity: 1; transform: translateY(0); }
            }
          `}</style>

          {items.map((item, i) => {
            if (item === 'separator') {
              return (
                <div
                  key={i}
                  style={{ height: 1, background: 'var(--border)', margin: '4px 0' }}
                />
              );
            }

            return (
              <button
                key={i}
                type="button"
                disabled={item.disabled}
                onClick={() => {
                  if (!item.disabled) { item.onClick(); setOpen(false); }
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  width: '100%',
                  padding: '7px 10px',
                  fontSize: 13,
                  border: 'none',
                  borderRadius: 5,
                  background: 'none',
                  color: item.destructive ? 'var(--danger)' : 'var(--textprimary)',
                  cursor: item.disabled ? 'not-allowed' : 'pointer',
                  opacity: item.disabled ? 0.4 : 1,
                  textAlign: 'left',
                  transition: 'background 100ms',
                }}
                onMouseEnter={(e) => {
                  if (!item.disabled) (e.currentTarget).style.background = 'var(--border)';
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget).style.background = 'none';
                }}
              >
                {item.icon && (
                  <span style={{ opacity: 0.7, flexShrink: 0, display: 'inline-flex' }}>
                    {item.icon}
                  </span>
                )}
                {item.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
