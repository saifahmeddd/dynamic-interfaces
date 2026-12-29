"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Role } from "@/types";
import { PrismMark, ROLES } from "@/components/brand/Prism";

const SUMMARY: Record<Role, string> = {
  pm: "Sprint progress, task health, project overview and team activity.",
  engineer: "Pull requests, assigned tickets, deployments and production errors.",
  cto: "Delivery risk, OKRs, project health and error rates across teams.",
  designer: "Figma files, open comments, handoff status and design system coverage.",
};

// Ray geometry: four rows of ROW px with GAP px between them, rays end at each row's centre.
const ROW = 92;
const GAP = 14;
const H = ROW * 4 + GAP * 3;
const MID = H / 2;

export default function Home() {
  const router = useRouter();
  const [hovered, setHovered] = useState<number | null>(null);

  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-6xl items-center gap-2 px-6 py-6">
        <PrismMark className="h-7 w-7" />
        <span className="text-base font-semibold" style={{ fontStretch: "88%" }}>Prism</span>
        <nav className="ml-auto flex items-center gap-1 text-[13px]">
          <Link href="/workspaces" className="rounded-lg px-3 py-1.5 text-textmuted transition-colors hover:bg-surface hover:text-textprimary">
            Workspaces
          </Link>
          <Link href="/connect" className="rounded-lg px-3 py-1.5 text-textmuted transition-colors hover:bg-surface hover:text-textprimary">
            Connect apps
          </Link>
        </nav>
      </header>

      <main className="mx-auto grid max-w-6xl items-center gap-12 px-6 pb-16 pt-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:pt-14">
        <section>
          <h1
            className="max-w-[13ch] text-[clamp(2.6rem,5.6vw,4.6rem)] font-semibold leading-[0.98] text-textprimary"
            style={{ fontStretch: "78%", letterSpacing: "-0.02em" }}
          >
            A dashboard that builds itself for the job you do.
          </h1>
          <p className="mt-6 max-w-[46ch] text-[17px] leading-relaxed text-textmuted">
            Pick a role. Prism’s agent reads your team’s tools, works out what matters this week and lays out the widgets while you watch.
          </p>
          <p className="mt-8 text-[13px] text-textmuted">
            Ask for a different view at any time, like “show me what is blocking the release”.
          </p>
        </section>

        <section aria-label="Choose a role" className="relative">
          <svg
            viewBox={`0 0 220 ${H}`}
            className="pointer-events-none absolute left-0 top-0 hidden h-full w-[220px] lg:block"
            aria-hidden
          >
            <path d={`M0 ${MID} H74`} stroke="var(--textprimary)" strokeWidth="2" strokeLinecap="round" className="beam" />
            <path
              d={`M104 ${MID - 74} L148 ${MID + 66} H60 Z`}
              fill="var(--surface)"
              stroke="var(--textprimary)"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            {ROLES.map((r, i) => {
              const y = ROW / 2 + i * (ROW + GAP);
              return (
                <path
                  key={r.id}
                  d={`M124 ${MID - 8 + i * 6} L220 ${y}`}
                  stroke={r.band}
                  strokeWidth={hovered === i ? 3.5 : 2}
                  strokeLinecap="round"
                  pathLength={1}
                  className="ray"
                  style={{ animationDelay: `${420 + i * 90}ms`, transition: "stroke-width 150ms" }}
                />
              );
            })}
          </svg>

          <ul className="flex flex-col lg:ml-[220px]" style={{ gap: GAP }}>
            {ROLES.map((r, i) => (
              <li key={r.id}>
                <button
                  id={`role-select-${r.id}`}
                  onClick={() => router.push(`/dashboard?role=${r.id}`)}
                  onMouseEnter={() => setHovered(i)}
                  onMouseLeave={() => setHovered(null)}
                  onFocus={() => setHovered(i)}
                  onBlur={() => setHovered(null)}
                  className="group relative flex w-full items-center gap-4 overflow-hidden rounded-2xl border border-border bg-surface px-5 text-left transition-colors hover:border-border-strong"
                  style={{ minHeight: ROW }}
                >
                  <span aria-hidden className={`absolute inset-y-0 left-0 w-1 ${r.bg}`} />
                  <span className="min-w-0">
                    <span className={`block text-[17px] font-semibold text-textprimary transition-colors ${r.hoverText}`}>
                      {r.label}
                    </span>
                    <span className="mt-1 block text-[13px] leading-snug text-textmuted">{SUMMARY[r.id]}</span>
                  </span>
                  <span className={`ml-auto shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 ${r.bg}`}>
                    Open
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <style>{`
        .beam { stroke-dasharray: 74; stroke-dashoffset: 74; animation: draw 420ms var(--ease-out) forwards; }
        .ray { stroke-dasharray: 1; stroke-dashoffset: 1; animation: draw 520ms var(--ease-out) forwards; }
        @keyframes draw { to { stroke-dashoffset: 0; } }
      `}</style>
    </div>
  );
}
