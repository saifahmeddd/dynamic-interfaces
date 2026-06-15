"use client";

import { useRouter } from "next/navigation";
import type { Role } from "@/types";
import type { LucideIcon } from "lucide-react";
import { BadgeCheck, CircleDot, LayoutGrid, Sparkles } from "lucide-react";

const ROLES: {
  id: Role;
  label: string;
  description: string;
  color: string;
  accent: string;
  icon: LucideIcon;
}[] = [
  {
    id: "pm",
    label: "Product Manager",
    description:
      "Sprint progress, team velocity, blockers, and roadmap at a glance.",
    color: "border-border/80 hover:border-textprimary",
    accent: "text-textmuted",
    icon: LayoutGrid,
  },
  {
    id: "designer",
    label: "Designer",
    description:
      "Figma files, handoff status, annotation feed, and asset library health.",
    color: "border-border/80 hover:border-textprimary",
    accent: "text-textmuted",
    icon: Sparkles,
  },
  {
    id: "engineer",
    label: "Engineer",
    description:
      "Your PRs, assigned issues, CI status, and blockers — all in one view.",
    color: "border-border/80 hover:border-textprimary",
    accent: "text-textmuted",
    icon: CircleDot,
  },
  {
    id: "cto",
    label: "CTO",
    description:
      "Team velocity, delivery risk, production health, and milestone tracking.",
    color: "border-border/80 hover:border-textprimary",
    accent: "text-textmuted",
    icon: BadgeCheck,
  },
];

export default function Home() {
  const router = useRouter();

  function selectRole(role: Role) {
    router.push(`/dashboard?role=${role}`);
  }

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-4">
      {/* Brand */}
      <div className="mb-12 text-center">
        <div className="inline-flex items-center gap-2 mb-4">
          <LayoutGrid className="h-8 w-8 text-textprimary" />
          <span className="text-xl font-semibold text-textprimary tracking-tight">
            Prism
          </span>
        </div>
        <h1 className="text-3xl font-semibold text-textprimary leading-tight">
          Your interface, built for your role.
        </h1>
        <p className="text-textmuted mt-3 text-base max-w-sm mx-auto">
          Select your role and watch the AI assemble your dashboard in real
          time.
        </p>
      </div>

      {/* Role cards */}
      <div className="flex flex-col gap-4 w-full max-w-md">
        {ROLES.map((role) => (
          <button
            key={role.id}
            id={`role-select-${role.id}`}
            onClick={() => selectRole(role.id)}
            className={`group w-full rounded-xl border bg-surface p-5 text-left transition-all duration-200 ${role.color}`}
          >
            <div className="flex items-start gap-4">
              <role.icon className={`mt-0.5 h-5 w-5 ${role.accent}`} />
              <div>
                <p className="text-sm font-semibold text-textprimary transition-colors">
                  {role.label}
                </p>
                <p className="text-xs text-textmuted mt-1">{role.description}</p>
              </div>
              <span className="ml-auto text-textmuted text-sm opacity-0 group-hover:opacity-100 transition-opacity mt-0.5">
                →
              </span>
            </div>
          </button>
        ))}
      </div>

      {/* Connect & Workspaces link */}
      <div className="mt-8 flex flex-col sm:flex-row items-center gap-2 sm:gap-4 text-xs text-textmuted text-center">
        <span>
          Need to connect your apps?{" "}
          <a
            href="/connect"
            className="text-textprimary hover:underline underline-offset-2 font-medium"
          >
            Set up integrations
          </a>
        </span>
        <span className="hidden sm:inline opacity-30">|</span>
        <span>
          Looking for project management?{" "}
          <a
            href="/workspaces"
            className="text-textprimary hover:underline underline-offset-2 font-medium"
          >
            Go to Workspaces →
          </a>
        </span>
      </div>
    </div>
  );
}
