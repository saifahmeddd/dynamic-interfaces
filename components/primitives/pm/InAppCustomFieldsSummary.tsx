"use client";

import Link from "next/link";
import type { PrimitiveStatus } from "@/types";

interface CustomFieldItem {
  id: string;
  name: string;
  field_type: string;
  options: any;
  is_required: boolean;
  href?: string;
}

interface InAppCustomFieldsSummaryProps {
  data?: CustomFieldItem[] | null;
  status?: PrimitiveStatus;
}

export function InAppCustomFieldsSummary({ data, status }: InAppCustomFieldsSummaryProps) {
  if (!data || data.length === 0) {
    return (
      <div className="surface-card flex flex-col items-center justify-center space-y-1 border-pm/20 p-4 text-center">
        <span className="text-xl">⚙</span>
        <h4 className="text-xs font-semibold tracking-[-0.01em] text-textprimary">No Custom Fields</h4>
        <p className="text-[10px] text-textmuted">Configure fields in workspace settings.</p>
      </div>
    );
  }

  return (
    <div className="surface-card overflow-hidden transition-all duration-200 hover:border-pm/30">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border/80 bg-surface/50 px-4 py-2.5">
        <div className="flex items-center gap-1.5">
          <span className="text-sm">⚙</span>
          <h4 className="text-xs font-semibold tracking-[-0.01em] text-textprimary">Custom Fields</h4>
        </div>
        <span className="text-[10px] font-mono text-pm bg-pm/10 rounded px-1.5 py-0.5">
          {data.length} Fields
        </span>
      </div>

      {/* Fields List */}
      <div className="p-3 space-y-2 max-h-[200px] overflow-y-auto">
        {data.map((field) => {
          const typeLabels: Record<string, string> = {
            select: "Dropdown",
            multi_select: "Multi-select",
            text: "Text",
            number: "Number",
            date: "Date",
            checkbox: "Checkbox",
          };
          const typeLabel = typeLabels[field.field_type.toLowerCase()] || field.field_type;

          return (
            <Link
              key={field.id}
              href={field.href ?? "#"}
              className="flex items-center justify-between p-2 rounded border border-border/30 bg-background/30 text-[11px]"
            >
              <div className="min-w-0">
                <p className="font-semibold text-textprimary truncate">
                  {field.name}
                  {field.is_required && <span className="text-danger ml-0.5">*</span>}
                </p>
                <p className="text-[10px] text-textmuted">{typeLabel}</p>
              </div>

              {/* Options details if any */}
              {Array.isArray(field.options) && field.options.length > 0 && (
                <span className="text-[9px] font-mono bg-border/40 text-textprimary px-1.5 py-0.5 rounded">
                  {field.options.length} options
                </span>
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
