'use client';

import Link from 'next/link';
import { useState } from 'react';
import { CommandPalette } from '@/components/pm/CommandPalette';
import { UserAvatar } from '@/components/pm/UserAvatar';
import { NotificationFeed } from '@/components/pm/NotificationFeed';
import { useRouter } from 'next/navigation';

interface Breadcrumb {
  label: string;
  href?: string;
}

interface PMTopbarProps {
  breadcrumbs?: Breadcrumb[];
  userEmail?: string;
  userName?: string;
  userId?: string;
  workspaceId?: string;
}

export function PMTopbar({ breadcrumbs = [], userEmail, userName, userId, workspaceId }: PMTopbarProps) {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const router = useRouter();

  // ⌘K shortcut
  if (typeof window !== 'undefined') {
    // Only run once
  }

  const handlePaletteSelect = (action: { type: string }) => {
    switch (action.type) {
      case 'create-task': break; // handled by pages
      case 'create-project': break;
      case 'goto-workspaces':
        router.push('/workspaces');
        break;
    }
  };

  return (
    <>
      <header
        style={{
          height: 'var(--topbar-height)',
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 16px',
          background: 'var(--background)',
          position: 'sticky',
          top: 0,
          zIndex: 50,
          flexShrink: 0,
        }}
      >
        {/* Breadcrumbs */}
        <nav style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <Link
            href="/workspaces"
            style={{ fontSize: 13, color: 'var(--textmuted)', textDecoration: 'none' }}
          >
            Prism
          </Link>
          {breadcrumbs.map((crumb, i) => (
            <span key={i} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <span style={{ color: 'var(--textmuted)', opacity: 0.4 }}>/</span>
              {crumb.href ? (
                <Link
                  href={crumb.href}
                  style={{
                    fontSize: 13,
                    color: i === breadcrumbs.length - 1 ? 'var(--textprimary)' : 'var(--textmuted)',
                    textDecoration: 'none',
                  }}
                >
                  {crumb.label}
                </Link>
              ) : (
                <span style={{ fontSize: 13, color: 'var(--textprimary)' }}>{crumb.label}</span>
              )}
            </span>
          ))}
        </nav>

        {/* Right actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '4px 10px',
              fontSize: 12,
              border: '1px solid var(--border)',
              borderRadius: 6,
              background: 'none',
              color: 'var(--textmuted)',
              cursor: 'pointer',
              transition: 'color 150ms',
            }}
          >
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <circle cx="5" cy="5" r="3.5" stroke="currentColor" strokeWidth="1.2" />
              <path d="M8 8L11 11" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
            </svg>
            Search
            <kbd style={{ fontSize: 10, opacity: 0.5 }}>⌘K</kbd>
          </button>

          {userId && <NotificationFeed userId={userId} />}

          <UserAvatar name={userName ?? userEmail} userId={userId} size="sm" />
        </div>
      </header>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onSelect={handlePaletteSelect}
        workspaceId={workspaceId}
      />
    </>
  );
}
