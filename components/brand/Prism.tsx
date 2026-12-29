import type { Role } from "@/types";

/** Role display order follows the spectrum the mark splits into. */
export const ROLES: { id: Role; label: string; text: string; hoverText: string; bg: string; band: string }[] = [
  { id: "pm",       label: "Product manager", text: "text-pm", hoverText: "group-hover:text-pm",       bg: "bg-pm",       band: "var(--pm)" },
  { id: "engineer", label: "Engineer",        text: "text-engineer", hoverText: "group-hover:text-engineer", bg: "bg-engineer", band: "var(--engineer)" },
  { id: "cto",      label: "CTO",             text: "text-cto", hoverText: "group-hover:text-cto",      bg: "bg-cto",      band: "var(--cto)" },
  { id: "designer", label: "Designer",        text: "text-designer", hoverText: "group-hover:text-designer", bg: "bg-designer", band: "var(--designer)" },
];

/** The Prism mark: a beam entering a triangle and leaving as the four role bands. */
export function PrismMark({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <path d="M1 15.5h9" stroke="var(--textprimary)" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M14 5 22 26H6L14 5Z" fill="var(--surface)" stroke="var(--textprimary)" strokeWidth="1.6" strokeLinejoin="round" />
      {ROLES.map((r, i) => (
        <path key={r.id} d={`M19 ${15 + i * 1.6} L31 ${9 + i * 4.6}`} stroke={r.band} strokeWidth="1.8" strokeLinecap="round" />
      ))}
    </svg>
  );
}
