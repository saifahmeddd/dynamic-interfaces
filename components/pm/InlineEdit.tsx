'use client';

import { useState, useRef, useCallback } from 'react';

interface InlineEditProps {
  value: string;
  onSave: (newValue: string) => void;
  placeholder?: string;
  className?: string;
  as?: 'input' | 'textarea';
}

export function InlineEdit({
  value,
  onSave,
  placeholder = 'Click to edit…',
  className = '',
  as: Tag = 'input',
}: InlineEditProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const inputRef = useRef<HTMLInputElement & HTMLTextAreaElement>(null);

  const startEdit = useCallback(() => {
    setDraft(value);
    setEditing(true);
    // Focus after render
    requestAnimationFrame(() => inputRef.current?.focus());
  }, [value]);

  const commit = useCallback(() => {
    setEditing(false);
    if (draft.trim() !== value) onSave(draft.trim());
  }, [draft, value, onSave]);

  const cancel = useCallback(() => {
    setDraft(value);
    setEditing(false);
  }, [value]);

  const sharedStyle: React.CSSProperties = {
    width: '100%',
    background: 'none',
    border: 'none',
    borderRadius: 4,
    padding: '2px 4px',
    fontSize: 'inherit',
    fontFamily: 'inherit',
    color: 'var(--textprimary)',
    outline: 'none',
    resize: 'none',
  };

  if (editing) {
    if (Tag === 'textarea') {
      return (
        <textarea
          ref={inputRef as React.RefObject<HTMLTextAreaElement>}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Escape') cancel();
          }}
          placeholder={placeholder}
          rows={3}
          style={{ ...sharedStyle, borderBottom: '1px solid var(--border)' }}
          className={className}
        />
      );
    }

    return (
      <input
        ref={inputRef as React.RefObject<HTMLInputElement>}
        type="text"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') commit();
          if (e.key === 'Escape') cancel();
        }}
        placeholder={placeholder}
        style={{ ...sharedStyle, borderBottom: '1px solid var(--border)' }}
        className={className}
      />
    );
  }

  return (
    <span
      role="button"
      tabIndex={0}
      onClick={startEdit}
      onKeyDown={(e) => e.key === 'Enter' && startEdit()}
      style={{
        display: 'block',
        padding: '2px 4px',
        cursor: 'text',
        borderBottom: '1px solid transparent',
        transition: 'border-color 150ms',
        color: value ? 'var(--textprimary)' : 'var(--textmuted)',
      }}
      onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.borderBottomColor = 'var(--border)'; }}
      onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.borderBottomColor = 'transparent'; }}
      className={className}
    >
      {value || placeholder}
    </span>
  );
}
