'use client';

import { useState } from 'react';

interface MarkdownEditorProps {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  minRows?: number;
}

// Simple, robust, self-contained regex-based markdown to HTML parser
export function parseMarkdown(md: string): string {
  if (!md) return '<p class="text-textmuted italic">No content</p>';

  let html = md
    // Escape HTML tags to prevent XSS
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  // Code blocks (fenced)
  html = html.replace(/```([\s\S]*?)```/g, (_, code) => {
    return `<pre class="bg-surface border border-border rounded-lg p-3 my-3 font-mono text-xs overflow-x-auto text-textprimary">${code.trim()}</pre>`;
  });

  // Inline code
  html = html.replace(/`([^`]+)`/g, '<code class="bg-border/50 font-mono text-xs px-1 rounded text-pm font-medium">$1</code>');

  // Headers (H1-H3)
  html = html.replace(/^### (.*$)/gim, '<h3 class="text-xs font-bold text-textprimary uppercase tracking-wider mt-4 mb-2">$1</h3>');
  html = html.replace(/^## (.*$)/gim, '<h2 class="text-sm font-semibold text-textprimary mt-4 mb-2">$1</h2>');
  html = html.replace(/^# (.*$)/gim, '<h1 class="text-base font-bold text-textprimary mt-4 mb-2 border-b border-border pb-1">$1</h1>');

  // Blockquotes
  html = html.replace(/^\> (.*$)/gim, '<blockquote class="border-l-2 border-pm pl-3 my-3 text-textmuted italic font-normal">$1</blockquote>');

  // Bold & Italic
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong class="font-bold text-textprimary">$1</strong>');
  html = html.replace(/\*([^*]+)\*/g, '<em class="italic text-textmuted">$1</em>');

  // Unordered lists
  html = html.replace(/^\s*[-*]\s+(.*$)/gim, '<li class="list-disc list-inside text-xs text-textprimary my-1">$1</li>');

  // Ordered lists
  html = html.replace(/^\s*\d+\.\s+(.*$)/gim, '<li class="list-decimal list-inside text-xs text-textprimary my-1">$1</li>');

  // Handle line breaks (paragraphs)
  const paragraphs = html.split(/\n\n+/);
  html = paragraphs
    .map((p) => {
      // If it already contains list items or block headers/code, don't wrap in <p>
      if (p.trim().startsWith('<li') || p.trim().startsWith('<h') || p.trim().startsWith('<pre') || p.trim().startsWith('<blockquote')) {
        return p;
      }
      return `<p class="text-xs text-textprimary leading-relaxed my-2">${p.replace(/\n/g, '<br/>')}</p>`;
    })
    .join('\n');

  return html;
}

export function MarkdownEditor({
  value,
  onChange,
  placeholder = 'Write in markdown…',
  minRows = 6,
}: MarkdownEditorProps) {
  const [mode, setMode] = useState<'edit' | 'preview' | 'split'>('edit');

  const previewHtml = parseMarkdown(value);

  return (
    <div className="border border-border rounded-xl bg-background overflow-hidden flex flex-col min-h-[220px]">
      {/* Controls toolbar */}
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-border bg-surface/50">
        <span className="text-[10px] text-textmuted font-mono uppercase tracking-wider">
          Markdown Editor
        </span>
        <div className="flex bg-border/40 p-0.5 rounded-lg">
          {(['edit', 'preview', 'split'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`px-2 py-1 text-[10px] font-semibold rounded capitalize transition-all select-none ${
                mode === m
                  ? 'bg-surface text-textprimary shadow-sm'
                  : 'text-textmuted hover:text-textprimary'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* Editor Body */}
      <div className="flex flex-1 min-h-0">
        {/* Edit Pane */}
        {(mode === 'edit' || mode === 'split') && (
          <textarea
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            rows={minRows}
            className={`flex-1 p-4 bg-transparent text-xs font-mono text-textprimary placeholder-textmuted focus:outline-none resize-none border-none leading-relaxed ${
              mode === 'split' ? 'border-r border-border' : ''
            }`}
          />
        )}

        {/* Preview Pane */}
        {(mode === 'preview' || mode === 'split') && (
          <div
            className="flex-1 p-4 overflow-y-auto max-h-[350px] select-text text-left"
            dangerouslySetInnerHTML={{ __html: previewHtml }}
          />
        )}
      </div>
    </div>
  );
}
