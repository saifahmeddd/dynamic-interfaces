"use client";

import Link from "next/link";
import { useState } from "react";
import type { PrimitiveStatus } from "@/types";

interface PageItem {
  id: string;
  parent_id: string | null;
  title: string;
  icon: string | null;
  href?: string;
}

interface InAppWikiTreeProps {
  data?: PageItem[] | null;
  status?: PrimitiveStatus;
}

interface TreeNode {
  id: string;
  title: string;
  icon: string | null;
  parent_id: string | null;
  href?: string;
  children: TreeNode[];
}

function PageTreeItem({ node, depth = 0 }: { node: TreeNode; depth: number }) {
  const [isOpen, setIsOpen] = useState(true);
  const hasChildren = node.children.length > 0;

  return (
    <div className="space-y-1 select-none">
      <Link
        href={node.href ?? "#"}
        style={{ paddingLeft: `${depth * 16 + 8}px` }}
        className="flex items-center gap-2 py-1.5 rounded-lg hover:bg-border/20 transition-all cursor-pointer group"
        onClick={() => hasChildren && setIsOpen(!isOpen)}
      >
        <span
          className={`text-[10px] text-textmuted transition-transform shrink-0 w-3 h-3 flex items-center justify-center
            ${hasChildren ? "" : "opacity-0"}
            ${isOpen ? "rotate-90" : ""}`}
        >
          ▶
        </span>
        <span className="text-sm shrink-0">{node.icon || "📄"}</span>
        <span className="text-xs text-textprimary truncate group-hover:text-pm transition-colors">
          {node.title}
        </span>
      </Link>

      {hasChildren && isOpen && (
        <div className="space-y-1">
          {node.children.map((child) => (
            <PageTreeItem key={child.id} node={child} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

export function InAppWikiTree({ data, status }: InAppWikiTreeProps) {
  if (!data || data.length === 0) {
    return (
      <div className="rounded-xl border border-pm/20 bg-surface p-6 flex flex-col items-center justify-center text-center space-y-2">
        <span className="text-3xl">📚</span>
        <h3 className="text-sm font-semibold text-textprimary">Wiki is Empty</h3>
        <p className="text-xs text-textmuted max-w-[240px]">
          Create wiki pages to document your product specs, plans, and team guides.
        </p>
      </div>
    );
  }

  // Build tree hierarchy
  const itemMap = new Map<string, TreeNode>();
  const roots: TreeNode[] = [];

  for (const page of data) {
    itemMap.set(page.id, {
      id: page.id,
      title: page.title,
      icon: page.icon,
      parent_id: page.parent_id,
      href: page.href,
      children: [],
    });
  }

  for (const node of itemMap.values()) {
    if (node.parent_id && itemMap.has(node.parent_id)) {
      itemMap.get(node.parent_id)!.children.push(node);
    } else {
      roots.push(node);
    }
  }

  return (
    <div className="rounded-xl border border-border bg-surface overflow-hidden transition-all duration-200 hover:border-pm/30">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-surface/50">
        <div className="flex items-center gap-2">
          <span className="text-lg">📚</span>
          <h3 className="text-sm font-semibold text-textprimary">Project Wiki Pages</h3>
        </div>
        <span className="text-xs font-mono text-pm bg-pm/10 rounded px-2.5 py-0.5 font-medium">
          {data.length} Docs
        </span>
      </div>

      {/* Collapsible Tree */}
      <div className="p-4 space-y-1 max-h-[350px] overflow-y-auto">
        {roots.map((root) => (
          <PageTreeItem key={root.id} node={root} depth={0} />
        ))}
      </div>
    </div>
  );
}
