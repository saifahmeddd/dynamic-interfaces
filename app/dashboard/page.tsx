"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Role } from "@/types";

export default function DashboardPage() {
  const router = useRouter();
  const [role] = useState<Role | null>(
    () =>
      typeof window !== "undefined"
        ? (localStorage.getItem("role") as Role | null)
        : null
  );


  useEffect(() => {
    if (!role) {
      router.replace("/");
    }
  }, [role, router]);

  if (!role) return null;

  return (
    <div className="min-h-screen bg-background text-textprimary p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-semibold">Dashboard</h1>
            <p className="text-textmuted text-sm mt-1">
              Viewing as <span className="capitalize font-medium text-textprimary">{role}</span>
            </p>
          </div>
          <button
            onClick={() => {
              localStorage.removeItem("role");
              router.push("/");
            }}
            className="text-sm text-textmuted hover:text-textprimary transition-colors"
          >
            Switch role
          </button>
        </div>
        <div className="text-textmuted text-sm">
          Layout will be rendered here by the AI agent.
        </div>
      </div>
    </div>
  );
}
