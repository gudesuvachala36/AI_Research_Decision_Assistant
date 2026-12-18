import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { cleanMarkdown, formatTime } from "../utils/formatters";
import {
  BookOpenIcon,
  BrainIcon,
  CheckIcon,
  ChevronDownIcon,
  CopyIcon,
  FileTextIcon,
  SparklesIcon,
} from "./Icons";

const SUGGESTED_QUESTIONS = [
  "How does AI improve strategic business decision-making?",
  "What are the primary drivers of AI readiness in organizations?",
  "Summarize the impact of Generative AI on organizational performance.",
  "What challenges and risks arise during digital transformation?",
];

function SourceCard({ source }) {
  const [expanded, setExpanded] = useState(false);
  const content = source.content || "No source preview available.";
  const isLong = content.length > 260;

  return (
    <article className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 transition hover:border-teal-300 hover:bg-white">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <FileTextIcon className="h-4 w-4 shrink-0 text-teal-600" />
          <p className="truncate text-xs font-semibold text-slate-800">
            {source.source || "Unknown source"}
          </p>
        </div>

        {source.page != null && (
          <span className="shrink-0 rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-700 ring-1 ring-teal-200">
            Page {source.page}
          </span>
        )}
      </div>

      <p
        className={`mt-2 whitespace-pre-wrap break-words text-xs leading-5 text-slate-600 ${
          !expanded && isLong ? "line-clamp-3" : ""
        }`}
      >
        {content}
      </p>

      {isLong && (
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="mt-1.5 text-[11px] font-semibold text-indigo-600 hover:text-indigo-800"
        >
          {expanded ? "Show less" : "Read full excerpt"}
        </button>
      )}
    </article>
  );
}

function ThreadEntry({ entry }) {
  const [copied, setCopied] = useState(false);
  const [sourcesOpen, setSourcesOpen] = useState(true);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(entry.answer);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures in restricted contexts.
    }
  }

  return (
    <div className="space-y-3">
      {/* User Question */}
      <div className="flex justify-end">
        <div className="max-w-2xl rounded-2xl rounded-tr-sm bg-indigo-600 px-4 py-3 text-sm text-white shadow-sm">
          <p className="whitespace-pre-wrap break-words font-medium leading-6">
            {entry.question}
          </p>
          {entry.timestamp && (
            <p className="mt-1 text-right text-[10px] text-indigo-200">
              {formatTime(entry.timestamp)}
            </p>
          )}
        </div>
      </div>

      {/* Assistant Answer */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-3 flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <BrainIcon className="h-4 w-4" />
            </div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Research Synthesis
            </span>
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-100"
          >
            {copied ? (
              <>
                <CheckIcon className="h-3.5 w-3.5 text-emerald-600" />
                Copied
              </>
            ) : (
              <>
                <CopyIcon className="h-3.5 w-3.5" />
                Copy
              </>
            )}
          </button>
        </div>

        <div className="markdown-body break-words">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>
            {cleanMarkdown(entry.answer)}
          </ReactMarkdown>
        </div>

        {/* Sources */}
        {entry.sources && entry.sources.length > 0 && (
          <div className="mt-5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setSourcesOpen((prev) => !prev)}
              className="flex w-full items-center justify-between text-left"
            >
              <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600">
                <BookOpenIcon className="h-4 w-4 text-teal-600" />
                Retrieved Sources
                <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-700 ring-1 ring-teal-200">
                  {entry.sources.length}
                </span>
              </span>
              <ChevronDownIcon
                className={`h-4 w-4 text-slate-400 transition-transform ${
                  sourcesOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {sourcesOpen && (
              <div className="mt-3 grid gap-2.5">
                {entry.sources.map((source, idx) => (
                  <SourceCard
                    key={`${source.source || "src"}-${source.page ?? "na"}-${idx}`}
                    source={source}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function ResearchThread({
  history,
  hasKnowledgeBase,
  busy,
  onSelectPrompt,
  onBuild,
}) {
  if (!hasKnowledgeBase) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
          <SparklesIcon className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-lg font-bold text-slate-900">
          Initialize Your Knowledge Base
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">
          Index the research documents in the backend repository (or upload your own PDF/TXT files) to unlock grounded AI research Q&amp;A with source citations.
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onBuild}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:bg-slate-300"
          >
            Build Knowledge Base Now
          </button>
        </div>
      </div>
    );
  }

  if (history.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-600">
          <SparklesIcon className="h-4 w-4" />
          Knowledge Base Ready
        </div>
        <h2 className="mt-1.5 text-lg font-bold text-slate-900">
          Ask a Research or Business Decision Question
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Try one of the starter research prompts below or type your own query.
        </p>

        <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
          {SUGGESTED_QUESTIONS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={busy}
              onClick={() => onSelectPrompt(prompt)}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-left text-xs font-medium leading-5 text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50/50 hover:text-indigo-900 disabled:opacity-50"
            >
              {prompt}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {history.map((entry) => (
        <ThreadEntry key={entry.id} entry={entry} />
      ))}
    </div>
  );
}
