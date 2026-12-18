import { useRef, useState } from "react";
import { formatBytes } from "../utils/formatters";
import {
  BrainIcon,
  CloseIcon,
  DatabaseIcon,
  FileTextIcon,
  FolderIcon,
  RefreshIcon,
  SpinnerIcon,
  TrashIcon,
  UploadCloudIcon,
} from "./Icons";

const ACCEPT = ".pdf,.txt,application/pdf,text/plain";

export default function Sidebar({
  sessionId,
  stagedFiles,
  onAddFiles,
  onRemoveStagedFile,
  onClearStagedFiles,
  indexedFiles,
  repoCount,
  onBuild,
  onOpenExplorer,
  onNewSession,
  busy,
  busyType,
  mobileOpen,
  onCloseMobile,
}) {
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef(null);

  function handleDrop(event) {
    event.preventDefault();
    setIsDragging(false);
    if (busy) return;
    const dropped = Array.from(event.dataTransfer?.files || []);
    if (dropped.length > 0) {
      onAddFiles(dropped);
    }
  }

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 backdrop-blur-sm lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-80 shrink-0 flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm">
              <BrainIcon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold leading-tight text-slate-900">
                Research Studio
              </p>
              <p className="text-[11px] font-medium text-slate-500">
                RAG Decision Assistant
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close sidebar"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 lg:hidden"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="custom-scrollbar flex-1 space-y-5 overflow-y-auto px-5 py-5">
          {/* File Explorer Shortcut Card */}
          <button
            type="button"
            onClick={() => {
              onCloseMobile();
              onOpenExplorer();
            }}
            className="group flex w-full items-center justify-between rounded-xl border border-indigo-200/80 bg-indigo-50/70 px-3.5 py-2.5 text-left transition hover:border-indigo-300 hover:bg-indigo-50"
          >
            <div className="flex items-center gap-2.5">
              <FolderIcon className="h-4 w-4 text-indigo-600" />
              <div>
                <p className="text-xs font-bold text-indigo-950">
                  File Explorer
                </p>
                <p className="text-[11px] text-indigo-700/80">
                  {repoCount} repository docs available
                </p>
              </div>
            </div>
            <kbd className="rounded border border-indigo-200 bg-white px-1.5 py-0.5 text-[11px] font-bold text-indigo-700 shadow-sm">
              F
            </kbd>
          </button>

          {/* Upload Dropzone */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Upload Documents
              </h2>
              <span className="text-[11px] font-medium text-slate-400">
                PDF / TXT • 10 MB
              </span>
            </div>

            <div
              onDragOver={(event) => {
                event.preventDefault();
                if (!busy) setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => !busy && inputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(event) => {
                if ((event.key === "Enter" || event.key === " ") && !busy) {
                  event.preventDefault();
                  inputRef.current?.click();
                }
              }}
              className={`rounded-xl border-2 border-dashed p-4 text-center transition ${
                busy
                  ? "cursor-not-allowed border-slate-200 bg-slate-50 opacity-60"
                  : isDragging
                    ? "cursor-pointer border-indigo-500 bg-indigo-50"
                    : "cursor-pointer border-slate-200 bg-slate-50/70 hover:border-indigo-300 hover:bg-indigo-50/40"
              }`}
            >
              <UploadCloudIcon className="mx-auto h-6 w-6 text-indigo-600" />
              <p className="mt-1.5 text-xs font-semibold text-slate-700">
                Click to browse or drag &amp; drop
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Adds files to your session queue
              </p>
              <input
                ref={inputRef}
                type="file"
                accept={ACCEPT}
                multiple
                disabled={busy}
                className="hidden"
                onChange={(event) => {
                  const chosen = Array.from(event.target.files || []);
                  if (chosen.length > 0) onAddFiles(chosen);
                  event.target.value = "";
                }}
              />
            </div>

            {stagedFiles.length > 0 && (
              <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Queued ({stagedFiles.length})
                  </span>
                  <button
                    type="button"
                    onClick={onClearStagedFiles}
                    disabled={busy}
                    className="text-[11px] font-semibold text-rose-600 hover:text-rose-700 disabled:opacity-50"
                  >
                    Clear
                  </button>
                </div>
                <ul className="max-h-40 space-y-1.5 overflow-y-auto pr-1">
                  {stagedFiles.map((file, index) => (
                    <li
                      key={`${file.name}-${file.size}-${index}`}
                      className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                    >
                      <FileTextIcon className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
                      <span className="min-w-0 flex-1 truncate font-medium text-slate-700">
                        {file.name}
                      </span>
                      <span className="shrink-0 text-[10px] text-slate-400">
                        {formatBytes(file.size)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onRemoveStagedFile(index)}
                        disabled={busy}
                        aria-label={`Remove ${file.name}`}
                        className="rounded p-0.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <TrashIcon className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Primary Build CTA */}
          <button
            type="button"
            onClick={onBuild}
            disabled={busy}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:from-indigo-700 hover:to-teal-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-indigo-200 disabled:cursor-not-allowed disabled:from-slate-300 disabled:to-slate-300"
          >
            {busyType === "build" ? (
              <SpinnerIcon className="h-4 w-4" />
            ) : (
              <DatabaseIcon className="h-4 w-4" />
            )}
            {busyType === "build"
              ? "Indexing Knowledge Base..."
              : stagedFiles.length > 0
                ? `Upload (${stagedFiles.length}) & Build KB`
                : "Build Knowledge Base"}
          </button>

          {/* Indexed Documents List */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Indexed Documents
              </h2>
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                {indexedFiles.length}
              </span>
            </div>

            {indexedFiles.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 px-3 py-4 text-center text-xs text-slate-400">
                Build the knowledge base to index repository &amp; uploaded files.
              </p>
            ) : (
              <ul className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
                {indexedFiles.map((doc, index) => (
                  <li
                    key={`${doc.name}-${index}`}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-200/80 bg-slate-50/70 px-2.5 py-2 text-xs"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <FileTextIcon className="h-3.5 w-3.5 shrink-0 text-teal-600" />
                      <span className="truncate font-medium text-slate-700">
                        {doc.name}
                      </span>
                    </div>
                    <span className="shrink-0 rounded bg-white px-1.5 py-0.5 text-[11px] font-semibold text-slate-600 ring-1 ring-slate-200">
                      {doc.chunks}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Footer Session Info */}
        <div className="border-t border-slate-200 bg-slate-50/80 px-5 py-3">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Session ID
              </p>
              <p className="truncate font-mono text-[11px] text-slate-600">
                {sessionId}
              </p>
            </div>
            <button
              type="button"
              onClick={onNewSession}
              disabled={busy}
              title="Start fresh research session"
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 disabled:opacity-50"
            >
              <RefreshIcon className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
