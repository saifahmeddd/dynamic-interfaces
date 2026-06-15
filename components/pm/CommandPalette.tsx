'use client';

import { useEffect, useRef, useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import { FolderPlus, LayoutGrid, Plus, Sparkles } from 'lucide-react';

interface CommandPaletteAction {
  type: string;
  id?: string;
}

interface QuickAction {
  icon: LucideIcon;
  label: string;
  shortcut?: string;
  action: CommandPaletteAction;
}

const QUICK_ACTIONS: QuickAction[] = [
  { icon: Plus, label: 'Create Task',     shortcut: 'C',  action: { type: 'create-task' } },
  { icon: FolderPlus, label: 'Create Project',  shortcut: 'P',  action: { type: 'create-project' } },
  { icon: LayoutGrid, label: 'Create Epic',     shortcut: 'E',  action: { type: 'create-epic' } },
  { icon: Sparkles, label: 'Go to Workspaces',              action: { type: 'goto-workspaces' } },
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
        className="surface-panel w-full max-w-[560px] overflow-hidden mx-4 animate-[palette-in_160ms_var(--ease-out)_forwards]"
      >
        {/* Search input */}
        <div className="flex items-center gap-2.5 border-b border-border/80 px-4 py-3">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="shrink-0 text-textmuted">
            <circle cx="6.5" cy="6.5" r="4.5" stroke="currentColor" strokeWidth="1.5" />
            <path d="M10 10L14 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setSelected(0); }}
            placeholder="Search actions…"
            className="flex-1 bg-transparent text-[15px] text-textprimary outline-none placeholder:text-textmuted/50"
          />
          <kbd className="rounded border border-border/80 px-1.5 py-0.5 text-[11px] text-textmuted">
            ESC
          </kbd>
        </div>

        {/* Results */}
        <div className="p-1.5">
          {filtered.length === 0 ? (
            <p className="m-0 px-3 py-2.5 text-[13px] text-textmuted">
              No results
            </p>
          ) : (
            filtered.map((item, i) => (
              <button
                key={item.label}
                type="button"
                onClick={() => { onSelect(item.action); onClose(); }}
                className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-textprimary transition-colors ${
                  i === selected ? 'bg-border' : 'hover:bg-border/60'
                }`}
                onMouseEnter={() => setSelected(i)}
              >
                <item.icon className="h-4 w-4 shrink-0 text-textmuted" />
                <span className="flex-1">{item.label}</span>
                {item.shortcut && (
                  <kbd className="rounded border border-border/80 px-1.5 py-0.5 text-[11px] text-textmuted">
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
