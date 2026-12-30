"use client";

import { use, useEffect } from "react";
import { useRouter } from "next/navigation";
import type { Role } from "@/types";
import DashboardClient from "@/components/shell/DashboardClient";

interface DashboardPageProps {
  searchParams: Promise<{ role?: string; workspaceId?: string }>;
}

const VALID_ROLES = new Set<string>(["pm", "designer", "engineer", "cto"]);

export default function DashboardPage({ searchParams }: DashboardPageProps) {
  const router = useRouter();
  const params = use(searchParams);
  const role = params.role;

  useEffect(() => {
    if (!role || !VALID_ROLES.has(role)) {
      router.replace("/");
    }
  }, [role, router]);

  if (!role || !VALID_ROLES.has(role)) return null;

  return <DashboardClient key={role} role={role as Role} />;
}
