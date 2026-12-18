import { useState } from "react";
import { ChevronDownIcon, DatabaseIcon, FileTextIcon, FolderIcon } from "./Icons";

export default function MetricsBar({
  apiStatus,
  repoCount,
  documentCount,
  chunkCount,
  indexedFiles,
  onRetryHealth,
  onOpenExplorer,
}) {
  const [showBreakdown, setShowBreakdown] = useState(false);

  const maxChunks = Math.max(1, ...indexedFiles.map((doc) => doc.chunks || 0));

  const statusConfig = {
    online: {
      dot: "bg-emerald-500",
      badge: "bg-emerald-50 text-emerald-700 ring-emerald-200",
      label: "API Online",
    },
    offline: {
      dot: "bg-rose-500",
      badge: "bg-rose-50 text-rose-700 ring-rose-200",
      label: "API Offline",
    },
    checking: {
      dot: "bg-amber-400 animate-pulse",
      badge: "bg-amber-50 text-amber-700 ring-amber-200",
      label: "Checking...",
    },
  }[apiStatus] || {
    dot: "bg-slate-400",
    badge: "bg-slate-100 text-slate-600 ring-slate-200",
    label: "Unknown",
  };

  return (
    <section className="space-y-3">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {/* API Status */}
        <button
          type="button"
          onClick={onRetryHealth}
          title="Click to re-check backend health"
          className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-3.5 text-left shadow-sm transition hover:border-slate-300"
        >
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Backend Status
          </span>
          <div className="mt-2 flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${statusConfig.badge}`}
            >
              <span className={`h-2 w-2 rounded-full ${statusConfig.dot}`} />
              {statusConfig.label}
            </span>
          </div>
        </button>

        {/* Repository Docs */}
        <button
          type="button"
          onClick={onOpenExplorer}
          className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-3.5 text-left shadow-sm transition hover:border-indigo-300"
        >
          <span className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Repository
            <FolderIcon className="h-3.5 w-3.5 text-indigo-500" />
          </span>
          <p className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900">
            {repoCount}
            <span className="ml-1.5 text-xs font-medium text-slate-400">files</span>
          </p>
        </button>

        {/* Indexed Docs */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
          <span className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Indexed Docs
            <FileTextIcon className="h-3.5 w-3.5 text-teal-600" />
          </span>
          <p className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900">
            {documentCount}
          </p>
        </div>

        {/* Chunks */}
        <button
          type="button"
          disabled={indexedFiles.length === 0}
          onClick={() => setShowBreakdown((prev) => !prev)}
          className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-3.5 text-left shadow-sm transition hover:border-amber-300 disabled:cursor-default disabled:hover:border-slate-200"
        >
          <span className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Total Chunks
            <DatabaseIcon className="h-3.5 w-3.5 text-amber-500" />
          </span>
          <div className="mt-1.5 flex items-center justify-between">
            <p className="text-2xl font-bold tracking-tight text-slate-900">
              {chunkCount}
            </p>
            {indexedFiles.length > 0 && (
              <ChevronDownIcon
                className={`h-4 w-4 text-slate-400 transition-transform ${
                  showBreakdown ? "rotate-180" : ""
                }`}
              />
            )}
          </div>
        </button>
      </div>

      {/* Expandable Chunk Distribution */}
      {showBreakdown && indexedFiles.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Chunk Distribution per Document
            </h3>
            <span className="text-xs text-slate-500">
              {documentCount} documents • {chunkCount} chunks
            </span>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {indexedFiles.map((doc, index) => (
              <div key={`${doc.name}-${index}`} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate font-medium text-slate-700">
                    {doc.name}
                  </span>
                  <span className="shrink-0 font-semibold text-amber-700">
                    {doc.chunks}
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-amber-100">
                  <div
                    className="h-full rounded-full bg-amber-500"
                    style={{ width: `${(doc.chunks / maxChunks) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
