'use client';

import { useEffect, useState, useRef } from 'react';
import { createClient } from '@/lib/supabase/client';
import { getNotifications, markAsRead, deleteNotification, clearAllNotifications } from '@/lib/pm/notifications';

interface NotificationFeedProps {
  userId: string;
}

interface NotificationItem {
  id: string;
  recipient_id: string;
  workspace_id: string | null;
  type: string;
  title: string;
  body: string | null;
  data: Record<string, any>;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
}

export function NotificationFeed({ userId }: NotificationFeedProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const supabase = createClient();

  const loadNotificationsList = async () => {
    const res = await getNotifications(supabase, userId);
    setNotifications((res.data as NotificationItem[]) ?? []);
  };

  useEffect(() => {
    loadNotificationsList();

    // Set up a simple poll interval to refresh notifications every 10 seconds
    const interval = setInterval(loadNotificationsList, 10000);

    return () => clearInterval(interval);
  }, [userId]);

  // Click outside to close handler
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleMarkRead = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const { error } = await markAsRead(supabase, id);
    if (!error) {
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true, read_at: new Date().toISOString() } : n))
      );
    }
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const { error } = await deleteNotification(supabase, id);
    if (!error) {
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    }
  };

  const handleClearAll = async () => {
    const { error } = await clearAllNotifications(supabase, userId);
    if (!error) {
      setNotifications([]);
    }
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const formatRelativeTime = (isoString: string) => {
    const date = new Date(isoString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.round(diffMs / 60000);
    const diffHours = Math.round(diffMs / 3600000);
    const diffDays = Math.round(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    return `${diffDays}d ago`;
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative h-8 w-8 rounded-lg border border-border flex items-center justify-center hover:bg-surface/50 text-textmuted hover:text-textprimary transition-all active:scale-[0.98]"
        title="Notifications"
      >
        {/* Bell SVG Icon */}
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>

        {/* Badge Dot */}
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-pm opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-pm"></span>
          </span>
        )}
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 bg-surface border border-border rounded-xl shadow-lg z-50 flex flex-col max-h-[400px]">
          {/* Header */}
          <div className="px-4 py-3 border-b border-border bg-surface/30 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-textprimary">Inbox</span>
              {unreadCount > 0 && (
                <span className="text-[10.5px] font-mono font-bold text-background bg-pm px-1.5 py-0.5 rounded-full">
                  {unreadCount} new
                </span>
              )}
            </div>

            {notifications.length > 0 && (
              <button
                onClick={handleClearAll}
                className="text-[11px] text-textmuted hover:text-danger hover:underline font-semibold"
              >
                Clear all
              </button>
            )}
          </div>

          {/* List */}
          <div className="flex-1 overflow-y-auto divide-y divide-border/60">
            {notifications.map((item) => (
              <div
                key={item.id}
                className={`p-3.5 flex items-start gap-2.5 transition-colors relative group ${
                  !item.is_read ? 'bg-pm/5 hover:bg-pm/10' : 'hover:bg-surface/50'
                }`}
              >
                {/* Unread Indicator */}
                {!item.is_read && (
                  <span className="h-1.5 w-1.5 rounded-full bg-pm shrink-0 mt-1.5" />
                )}

                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-textmuted font-mono">
                      {formatRelativeTime(item.created_at)}
                    </span>
                  </div>

                  <p className="text-xs font-semibold text-textprimary leading-tight">
                    {item.title}
                  </p>

                  {item.body && (
                    <p className="text-[11px] text-textmuted leading-relaxed line-clamp-3">
                      {item.body}
                    </p>
                  )}
                </div>

                {/* Hover Actions */}
                <div className="flex flex-col gap-1 items-center opacity-0 group-hover:opacity-100 transition-opacity ml-1.5 shrink-0">
                  {!item.is_read && (
                    <button
                      onClick={(e) => handleMarkRead(item.id, e)}
                      title="Mark as read"
                      className="p-1 text-[11px] text-textmuted hover:text-pm bg-background/50 border border-border rounded"
                    >
                      ✓
                    </button>
                  )}
                  <button
                    onClick={(e) => handleDelete(item.id, e)}
                    title="Dismiss"
                    className="p-1 text-[11px] text-textmuted hover:text-danger bg-background/50 border border-border rounded"
                  >
                    ×
                  </button>
                </div>
              </div>
            ))}

            {notifications.length === 0 && (
              <div className="p-8 text-center text-xs text-textmuted">
                <span className="text-lg block mb-1">📬</span>
                Your notifications inbox is empty
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
