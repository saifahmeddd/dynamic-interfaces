'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { Workspace, Project, Page } from '@/types/pm';

interface PMSidebarProps {
  workspace: Workspace;
  projects: Project[];
  pages?: Page[];
  activeProjectId?: string;
}

const NAV_ITEMS = [
  { label: 'Projects', icon: '⊞', href: (wId: string) => `/workspaces/${wId}` },
  { label: 'Members',  icon: '◎', href: (wId: string) => `/workspaces/${wId}/members` },
  { label: 'Settings', icon: '⊙', href: (wId: string) => `/workspaces/${wId}/settings` },
];

const PROJECT_NAV = [
  { label: 'Tasks',         href: (wId: string, pId: string) => `/workspaces/${wId}/${pId}` },
  { label: 'Board',         href: (wId: string, pId: string) => `/workspaces/${wId}/${pId}/board` },
  { label: 'Epics',         href: (wId: string, pId: string) => `/workspaces/${wId}/${pId}/epics` },
  { label: 'Pages',         href: (wId: string, pId: string) => `/workspaces/${wId}/${pId}/pages` },
  { label: 'Labels',        href: (wId: string, pId: string) => `/workspaces/${wId}/${pId}/labels` },
  { label: 'Custom Fields', href: (wId: string, pId: string) => `/workspaces/${wId}/${pId}/custom-fields` },
];

export function PMSidebar({ workspace, projects, activeProjectId }: PMSidebarProps) {
  const pathname = usePathname();

  const isActive = (href: string) => pathname === href;
  const isActivePrefix = (href: string) => pathname.startsWith(href);

  return (
    <nav
      style={{
        width: 'var(--sidebar-width)',
        flexShrink: 0,
        borderRight: '1px solid var(--border)',
        height: '100vh',
        position: 'sticky',
        top: 0,
        display: 'flex',
        flexDirection: 'column',
        background: 'var(--background)',
        overflowY: 'auto',
      }}
    >
      {/* Workspace name */}
      <div style={{ padding: '16px 14px 12px', borderBottom: '1px solid var(--border)' }}>
        <Link
          href="/workspaces"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            textDecoration: 'none',
            color: 'var(--textprimary)',
          }}
        >
          <span style={{ fontSize: 18 }}>◎</span>
          <span style={{ fontSize: 13, fontWeight: 600, letterSpacing: '-0.01em', lineHeight: 1.2 }}>
            {workspace.name}
          </span>
        </Link>
      </div>

      {/* Workspace-level nav */}
      <div style={{ padding: '8px 8px 4px' }}>
        {NAV_ITEMS.map((item) => {
          const href = item.href(workspace.id);
          const active = isActive(href);
          return (
            <Link
              key={href}
              href={href}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 7,
                padding: '6px 8px',
                borderRadius: 6,
                fontSize: 13,
                textDecoration: 'none',
                color: active ? 'var(--textprimary)' : 'var(--textmuted)',
                background: active ? 'var(--surface)' : 'none',
                transition: 'background 100ms, color 100ms',
              }}
            >
              <span style={{ fontSize: 12, opacity: 0.7 }}>{item.icon}</span>
              {item.label}
            </Link>
          );
        })}
      </div>

      {/* Projects list */}
      {projects.length > 0 && (
        <div style={{ padding: '12px 8px 4px' }}>
          <p
            style={{
              fontSize: 10,
              fontWeight: 600,
              letterSpacing: '0.08em',
              color: 'var(--textmuted)',
              padding: '0 8px',
              margin: '0 0 4px',
              textTransform: 'uppercase',
            }}
          >
            Projects
          </p>

          {projects.map((project) => {
            const baseHref = `/workspaces/${workspace.id}/${project.id}`;
            const expanded = activeProjectId === project.id || isActivePrefix(baseHref);

            return (
              <div key={project.id}>
                <Link
                  href={baseHref}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 7,
                    padding: '6px 8px',
                    borderRadius: 6,
                    fontSize: 13,
                    textDecoration: 'none',
                    color: isActive(baseHref) ? 'var(--textprimary)' : 'var(--textmuted)',
                    background: isActive(baseHref) ? 'var(--surface)' : 'none',
                    transition: 'background 100ms, color 100ms',
                  }}
                >
                  <span
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      backgroundColor: project.color,
                      flexShrink: 0,
                    }}
                  />
                  <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {project.name}
                  </span>
                  <span style={{ fontSize: 10, opacity: 0.5 }}>{project.identifier}</span>
                </Link>

                {/* Sub-nav when project is expanded */}
                {expanded && (
                  <div style={{ paddingLeft: 22, marginBottom: 4 }}>
                    {PROJECT_NAV.map((sub) => {
                      const subHref = sub.href(workspace.id, project.id);
                      const subActive = isActive(subHref);
                      return (
                        <Link
                          key={subHref}
                          href={subHref}
                          style={{
                            display: 'block',
                            padding: '4px 8px',
                            borderRadius: 5,
                            fontSize: 12,
                            textDecoration: 'none',
                            color: subActive ? 'var(--textprimary)' : 'var(--textmuted)',
                            background: subActive ? 'var(--surface)' : 'none',
                            transition: 'background 100ms, color 100ms',
                          }}
                        >
                          {sub.label}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </nav>
  );
}
