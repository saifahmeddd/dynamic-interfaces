'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { Workspace, Project, Page } from '@/types/pm';
import { LayoutGrid, Settings2, Users } from 'lucide-react';

interface PMSidebarProps {
  workspace: Workspace;
  projects: Project[];
  pages?: Page[];
  activeProjectId?: string;
}

const NAV_ITEMS = [
  { label: 'Projects', icon: LayoutGrid, href: (wId: string) => `/workspaces/${wId}` },
  { label: 'Members',  icon: Users, href: (wId: string) => `/workspaces/${wId}/members` },
  { label: 'Settings', icon: Settings2, href: (wId: string) => `/workspaces/${wId}/settings` },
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
      className="sticky top-0 flex h-screen w-(--sidebar-width) shrink-0 flex-col overflow-y-auto border-r border-border/80 bg-background/92 backdrop-blur"
    >
      {/* Workspace name */}
      <div className="border-b border-border/80 px-4 py-4">
        <Link
          href="/workspaces"
          className="flex items-center gap-2 rounded-xl border border-border/0 px-2 py-1.5 text-textprimary transition-colors hover:border-border/80 hover:bg-surface/60"
        >
          <LayoutGrid className="h-5 w-5 text-textprimary" />
          <span className="min-w-0 truncate text-[13px] font-semibold tracking-[-0.01em] leading-none">
            {workspace.name}
          </span>
        </Link>
      </div>

      {/* Workspace-level nav */}
      <div className="px-2 py-2">
        {NAV_ITEMS.map((item) => {
          const href = item.href(workspace.id);
          const active = isActive(href);
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-2 rounded-lg px-3 py-2 text-[13px] transition-colors duration-150 ${
                active
                  ? 'border border-border/80 bg-surface text-textprimary shadow-sm'
                  : 'text-textmuted hover:bg-surface/70 hover:text-textprimary'
              }`}
            >
              <item.icon className="h-3.5 w-3.5 opacity-70" />
              {item.label}
            </Link>
          );
        })}
      </div>

      {/* Projects list */}
      {projects.length > 0 && (
        <div className="px-2 pb-2 pt-3">
          <p
            className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-textmuted/70"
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
                  className={`flex items-center gap-2 rounded-lg px-3 py-2 text-[13px] transition-colors duration-150 ${
                    isActive(baseHref)
                      ? 'border border-border/80 bg-surface text-textprimary shadow-sm'
                      : 'text-textmuted hover:bg-surface/70 hover:text-textprimary'
                  }`}
                >
                  <span className="h-2 w-2 shrink-0 rounded-full shadow-[0_0_0_3px_rgba(255,255,255,0.02)]" style={{ backgroundColor: project.color }} />
                  <span className="min-w-0 flex-1 truncate">
                    {project.name}
                  </span>
                  <span className="text-[10px] uppercase opacity-50">{project.identifier}</span>
                </Link>

                {/* Sub-nav when project is expanded */}
                {expanded && (
                  <div className="mb-2 pl-6">
                    {PROJECT_NAV.map((sub) => {
                      const subHref = sub.href(workspace.id, project.id);
                      const subActive = isActive(subHref);
                      return (
                        <Link
                          key={subHref}
                          href={subHref}
                          className={`block rounded-md px-3 py-1.5 text-xs transition-colors duration-150 ${
                            subActive
                              ? 'bg-surface text-textprimary shadow-sm'
                              : 'text-textmuted hover:bg-surface/70 hover:text-textprimary'
                          }`}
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
