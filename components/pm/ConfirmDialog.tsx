'use client';

import { useEffect, useRef } from 'react';

interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description?: string;
  confirmLabel?: string;
  isDestructive?: boolean;
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  isDestructive = false,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (open) {
      if (!el.open) el.showModal();
    } else {
      if (el.open) el.close();
    }
  }, [open]);

  // Close on backdrop click
  const handleDialogClick = (e: React.MouseEvent<HTMLDialogElement>) => {
    const rect = dialogRef.current?.getBoundingClientRect();
    if (!rect) return;
    const { clientX: x, clientY: y } = e;
    if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) {
      onClose();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      onClick={handleDialogClick}
      onKeyDown={(e) => e.key === 'Escape' && onClose()}
      style={{
        border: '1px solid var(--border)',
        borderRadius: 10,
        background: 'var(--surface)',
        color: 'var(--textprimary)',
        padding: 0,
        maxWidth: 400,
        width: '90%',
        boxShadow: 'none',
        outline: 'none',
      }}
    >
      <style>{`
        dialog::backdrop {
          background: rgba(0,0,0,0.6);
          backdrop-filter: blur(2px);
        }
      `}</style>
      <div style={{ padding: '24px 24px 20px' }}>
        <p style={{ fontSize: 15, fontWeight: 600, margin: '0 0 8px', color: 'var(--textprimary)' }}>
          {title}
        </p>
        {description && (
          <p style={{ fontSize: 13, color: 'var(--textmuted)', margin: 0 }}>{description}</p>
        )}
      </div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'flex-end',
          gap: 8,
          padding: '12px 24px',
          borderTop: '1px solid var(--border)',
        }}
      >
        <button
          type="button"
          onClick={onClose}
          style={{
            padding: '6px 14px',
            fontSize: 13,
            border: '1px solid var(--border)',
            borderRadius: 6,
            background: 'none',
            color: 'var(--textmuted)',
            cursor: 'pointer',
            transition: 'transform 160ms var(--ease-out), color 150ms',
          }}
          onMouseDown={(e) => { (e.currentTarget).style.transform = 'scale(0.97)'; }}
          onMouseUp={(e) => { (e.currentTarget).style.transform = 'scale(1)'; }}
          onMouseLeave={(e) => { (e.currentTarget).style.transform = 'scale(1)'; }}
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => { onConfirm(); onClose(); }}
          style={{
            padding: '6px 14px',
            fontSize: 13,
            border: 'none',
            borderRadius: 6,
            background: isDestructive ? 'var(--danger)' : 'var(--textprimary)',
            color: isDestructive ? '#fff' : 'var(--background)',
            cursor: 'pointer',
            fontWeight: 500,
            transition: 'transform 160ms var(--ease-out)',
          }}
          onMouseDown={(e) => { (e.currentTarget).style.transform = 'scale(0.97)'; }}
          onMouseUp={(e) => { (e.currentTarget).style.transform = 'scale(1)'; }}
          onMouseLeave={(e) => { (e.currentTarget).style.transform = 'scale(1)'; }}
        >
          {confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
