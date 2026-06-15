'use client';

import Link from 'next/link';
import { useState } from 'react';
import { CommandPalette } from '@/components/pm/CommandPalette';
import { UserAvatar } from '@/components/pm/UserAvatar';
import { NotificationFeed } from '@/components/pm/NotificationFeed';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';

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
        className="sticky top-0 z-50 flex h-(--topbar-height) shrink-0 items-center justify-between border-b border-border/80 bg-background/92 px-5 backdrop-blur"
      >
        {/* Breadcrumbs */}
        <nav className="flex items-center gap-2 text-[13px]">
          <Link
            href="/workspaces"
            className="rounded-md px-1.5 py-1 text-textmuted transition-colors hover:text-textprimary"
          >
            Prism
          </Link>
          {breadcrumbs.map((crumb, i) => (
            <span key={i} className="flex items-center gap-2">
              <span className="text-textmuted/40">/</span>
              {crumb.href ? (
                <Link
                  href={crumb.href}
                  className={i === breadcrumbs.length - 1 ? 'rounded-md bg-surface/70 px-1.5 py-1 text-textprimary shadow-sm' : 'rounded-md px-1.5 py-1 text-textmuted transition-colors hover:text-textprimary'}
                >
                  {crumb.label}
                </Link>
              ) : (
                <span className="rounded-md bg-surface/70 px-1.5 py-1 text-textprimary shadow-sm">{crumb.label}</span>
              )}
            </span>
          ))}
        </nav>

        {/* Right actions */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="inline-flex h-8 items-center gap-2 rounded-lg border border-border/80 bg-surface/70 px-3 text-xs text-textmuted shadow-sm transition-colors duration-150 hover:border-border hover:text-textprimary active:scale-[0.98]"
          >
            <Search className="h-3 w-3" />
            Search
            <kbd className="text-[10px] text-textmuted/60">⌘K</kbd>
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
