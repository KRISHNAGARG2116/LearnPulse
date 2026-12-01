import React from 'react';
import { AlertCircle, CheckCircle2, Clock, Loader2, Sparkles, Tag, X } from 'lucide-react';
import { SummarizeResponse } from '../types/lms';

interface SummaryReaderModalProps {
  isOpen: boolean;
  title: string;
  createdAt?: string;
  loading?: boolean;
  error?: string | null;
  summary: SummarizeResponse | null;
  onClose: () => void;
}

function renderInlineMarkdown(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={i} className="font-semibold text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={i}
          className="px-1.5 py-0.5 rounded bg-slate-800 text-indigo-300 font-mono text-[12px]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

function renderFormattedMarkdown(text: string): React.ReactNode[] {
  const lines = text.split('\n');
  const nodes: React.ReactNode[] = [];
  let listItems: { ordered: boolean; content: string }[] = [];
  let olCounter = 1;
  let olStart = 1;
  let paraLines: string[] = [];

  const flushParagraph = () => {
    if (paraLines.length > 0) {
      const joined = paraLines.join(' ').trim();
      if (joined) {
        nodes.push(
          <p key={`p-${nodes.length}`} className="text-sm text-slate-200 leading-relaxed">
            {renderInlineMarkdown(joined)}
          </p>
        );
      }
      paraLines = [];
      olCounter = 1;
    }
  };

  const flushList = (resetOrdered = false) => {
    if (listItems.length > 0) {
      const isOrdered = listItems[0].ordered;
      const ListTag = isOrdered ? 'ol' : 'ul';
      const listClass = isOrdered
        ? 'list-decimal list-inside space-y-1.5 text-sm text-slate-200 pl-1'
        : 'list-disc list-inside space-y-1.5 text-sm text-slate-200 pl-4';
      nodes.push(
        <ListTag
          key={`list-${nodes.length}`}
          className={listClass}
          {...(isOrdered ? { start: olStart } : {})}
        >
          {listItems.map((item, idx) => (
            <li key={idx} className="leading-relaxed">
              {renderInlineMarkdown(item.content)}
            </li>
          ))}
        </ListTag>
      );
      if (isOrdered) {
        olCounter += listItems.length;
      }
      listItems = [];
    }
    if (resetOrdered) {
      olCounter = 1;
    }
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      flushParagraph();
      flushList(false);
      continue;
    }

    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      flushParagraph();
      flushList(true);
      const level = headingMatch[1].length;
      const headingText = headingMatch[2].replace(/\*\*/g, '');
      const headingClass =
        level <= 2
          ? 'text-base font-bold text-indigo-300 tracking-tight pt-2 border-b border-slate-800/80 pb-1'
          : 'text-sm font-semibold text-sky-300 tracking-tight pt-1';
      nodes.push(
        <h4 key={`h-${nodes.length}`} className={headingClass}>
          {headingText}
        </h4>
      );
      continue;
    }

    const ulMatch = trimmed.match(/^[-*•]\s+(.+)$/);
    if (ulMatch) {
      flushParagraph();
      if (listItems.length > 0 && listItems[0].ordered) flushList(false);
      listItems.push({ ordered: false, content: ulMatch[1] });
      continue;
    }

    const olMatch = trimmed.match(/^(\d+)\.\s+(.+)$/);
    if (olMatch) {
      flushParagraph();
      if (listItems.length > 0 && !listItems[0].ordered) flushList(false);
      if (listItems.length === 0) {
        const explicitNum = parseInt(olMatch[1], 10);
        olStart = explicitNum > 1 ? explicitNum : olCounter;
        olCounter = olStart;
      }
      listItems.push({ ordered: true, content: olMatch[2] });
      continue;
    }

    flushList(true);
    paraLines.push(trimmed);
  }

  flushParagraph();
  flushList(true);
  return nodes;
}

export const SummaryReaderModal: React.FC<SummaryReaderModalProps> = ({
  isOpen,
  title,
  createdAt,
  loading = false,
  error = null,
  summary,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-3xl max-h-[85vh] flex flex-col shadow-2xl relative">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 p-6 pb-4 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-purple-600 text-white flex items-center justify-center shadow-lg shadow-indigo-600/30 shrink-0">
              <Sparkles className="w-5 h-5 text-amber-300" />
            </div>
            <div className="min-w-0">
              <h3 className="text-lg font-bold text-white truncate">{title || 'AI Document Summary'}</h3>
              <div className="flex items-center gap-3 text-xs text-slate-400">
                <span>Structured Study Summary</span>
                {createdAt && (
                  <span className="inline-flex items-center gap-1 text-slate-500">
                    <Clock className="w-3 h-3" />
                    {new Date(createdAt).toLocaleString()}
                  </span>
                )}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close summary"
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {loading && (
            <div className="py-16 text-center space-y-4">
              <Loader2 className="w-10 h-10 animate-spin text-indigo-400 mx-auto" />
              <div className="space-y-1">
                <h4 className="text-sm font-semibold text-white">Synthesizing Course Material...</h4>
                <p className="text-xs text-slate-400">
                  Generating detailed topic explanations, takeaways, and keywords...
                </p>
              </div>
            </div>
          )}

          {error && !loading && (
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm space-y-2">
              <div className="flex items-center gap-2 font-semibold">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>Summarization Error</span>
              </div>
              <p className="text-xs text-rose-300">{error}</p>
            </div>
          )}

          {summary && !loading && (
            <div className="space-y-5">
              <div className="space-y-2">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Detailed Summary
                </span>
                <div className="p-5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3">
                  {renderFormattedMarkdown(summary.summary)}
                </div>
              </div>

              {summary.keyTakeaways && summary.keyTakeaways.length > 0 && (
                <div className="space-y-2">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                    Key Takeaways ({summary.keyTakeaways.length})
                  </span>
                  <ul className="space-y-2">
                    {summary.keyTakeaways.map((item, idx) => (
                      <li
                        key={idx}
                        className="p-3 rounded-xl bg-slate-950/50 border border-slate-800/80 text-xs text-slate-200 leading-relaxed flex items-start gap-2.5"
                      >
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                        <span>{renderInlineMarkdown(item)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {summary.keywords && summary.keywords.length > 0 && (
                <div className="space-y-2">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                    Core Concept Keywords
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {summary.keywords.map((kw, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-xs font-medium"
                      >
                        <Tag className="w-3 h-3 text-indigo-400" />
                        <span>{kw}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end px-6 py-4 border-t border-slate-800 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
