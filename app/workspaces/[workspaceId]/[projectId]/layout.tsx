'use client';

import { use, useEffect, useState } from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import type { Workspace, Project } from '@/types/pm';
import { getWorkspace } from '@/lib/pm/workspaces';
import { getProjects, getProject } from '@/lib/pm/projects';
import { PMSidebar } from '@/components/pm/layout/PMSidebar';
import { PMTopbar } from '@/components/pm/layout/PMTopbar';
import { TaskDrawer } from '@/components/pm/tasks/TaskDrawer';

interface ProjectLayoutProps {
  children: React.ReactNode;
  params: Promise<{ workspaceId: string; projectId: string }>;
}

export default function ProjectLayout({ children, params }: ProjectLayoutProps) {
  const resolvedParams = use(params);
  const workspaceId = resolvedParams.workspaceId;
  const projectId = resolvedParams.projectId;
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();

  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);

  const activeTaskId = searchParams.get('task') || null;

  const supabase = createClient();

  useEffect(() => {
    async function loadData() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.replace('/login');
        return;
      }
      setUserId(user.id);

      const [wsRes, projectsRes, projectRes] = await Promise.all([
        getWorkspace(supabase, workspaceId),
        getProjects(supabase, workspaceId),
        getProject(supabase, projectId),
      ]);

      if (wsRes.error || !wsRes.data || projectRes.error || !projectRes.data) {
        router.replace(`/workspaces/${workspaceId}`);
        return;
      }

      setWorkspace(wsRes.data);
      setProjects(projectsRes.data ?? []);
      setProject(projectRes.data);
      setLoading(false);
    }
    loadData();
  }, [workspaceId, projectId, router, supabase]);

  const handleCloseDrawer = () => {
    // Remove search param from URL
    const nextParams = new URLSearchParams(searchParams.toString());
    nextParams.delete('task');
    router.replace(`${pathname}?${nextParams.toString()}`);
  };

  if (loading || !workspace || !project) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <span className="text-sm text-textmuted animate-pulse">Loading project shell...</span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex text-textprimary">
      {/* Left Sidebar */}
      <PMSidebar workspace={workspace} projects={projects} activeProjectId={projectId} />

      {/* Main Container */}
      <div className="flex-1 flex flex-col min-w-0 relative">
        {/* Topbar */}
        <PMTopbar
          breadcrumbs={[
            { label: workspace.name, href: `/workspaces/${workspace.id}` },
            { label: project.name },
          ]}
          workspaceId={workspace.id}
          userId={userId ?? undefined}
        />

        {/* Content Pane */}
        <div className="flex-1 overflow-y-auto">
          {children}
        </div>

        {/* Right Task Details Drawer */}
        {activeTaskId && (
          <TaskDrawer
            taskId={activeTaskId}
            onClose={handleCloseDrawer}
            workspaceId={workspaceId}
            projectId={projectId}
          />
        )}
      </div>
    </div>
  );
}
