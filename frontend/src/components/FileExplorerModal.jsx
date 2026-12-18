import { useEffect, useMemo, useRef, useState } from "react";
import { formatBytes, getFileExtension } from "../utils/formatters";
import {
  CloseIcon,
  DatabaseIcon,
  FileTextIcon,
  FolderIcon,
  RefreshIcon,
  SearchIcon,
  SpinnerIcon,
  TrashIcon,
  UploadCloudIcon,
} from "./Icons";

const ACCEPT = ".pdf,.txt,application/pdf,text/plain";

export default function FileExplorerModal({
  isOpen,
  onClose,
  repoDocuments,
  repoLoading,
  onRefreshRepo,
  stagedFiles,
  onAddFiles,
  onRemoveStagedFile,
  onClearStagedFiles,
  indexedFiles,
  onBuild,
  busy,
  busyType,
}) {
  const [activeTab, setActiveTab] = useState("repo");
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;
    function handleKeyDown(event) {
      if (event.key === "Escape") {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const filteredRepoDocs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return repoDocuments.filter((doc) => {
      const ext = (doc.type || getFileExtension(doc.name)).toLowerCase();
      if (typeFilter !== "all" && ext !== typeFilter) return false;
      if (!q) return true;
      return (
        doc.name.toLowerCase().includes(q) ||
        (doc.path || "").toLowerCase().includes(q)
      );
    });
  }, [repoDocuments, query, typeFilter]);

  const maxChunks = useMemo(
    () => Math.max(1, ...indexedFiles.map((doc) => doc.chunks || 0)),
    [indexedFiles]
  );

  if (!isOpen) return null;

  function handleDrop(event) {
    event.preventDefault();
    setIsDragging(false);
    const dropped = Array.from(event.dataTransfer?.files || []);
    if (dropped.length > 0) {
      onAddFiles(dropped);
      setActiveTab("staged");
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="file-explorer-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/80 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <FolderIcon className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2
                  id="file-explorer-title"
                  className="text-base font-bold text-slate-900"
                >
                  Document File Explorer
                </h2>
                <kbd className="hidden rounded border border-slate-300 bg-white px-1.5 py-0.5 text-[11px] font-semibold text-slate-500 sm:inline-block">
                  F
                </kbd>
              </div>
              <p className="text-xs text-slate-500">
                Browse backend repository files, stage local PDF/TXT uploads, and inspect indexed chunks
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close file explorer"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-2.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActiveTab("repo")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === "repo"
                  ? "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <FolderIcon className="h-3.5 w-3.5" />
              Repository Data
              <span className="rounded-full bg-white px-1.5 py-0.5 text-[11px] text-slate-600 shadow-sm">
                {repoDocuments.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("staged")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === "staged"
                  ? "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <UploadCloudIcon className="h-3.5 w-3.5" />
              Local Uploads
              <span className="rounded-full bg-white px-1.5 py-0.5 text-[11px] text-slate-600 shadow-sm">
                {stagedFiles.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("indexed")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === "indexed"
                  ? "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <DatabaseIcon className="h-3.5 w-3.5" />
              Indexed Chunks
              <span className="rounded-full bg-white px-1.5 py-0.5 text-[11px] text-slate-600 shadow-sm">
                {indexedFiles.length}
              </span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-indigo-300 hover:bg-indigo-50/50 hover:text-indigo-700 disabled:opacity-50"
          >
            <UploadCloudIcon className="h-3.5 w-3.5" />
            Open OS File Explorer
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept={ACCEPT}
            multiple
            className="hidden"
            onChange={(event) => {
              const chosen = Array.from(event.target.files || []);
              if (chosen.length > 0) {
                onAddFiles(chosen);
                setActiveTab("staged");
              }
              event.target.value = "";
            }}
          />
        </div>

        {/* Body */}
        <div className="custom-scrollbar min-h-[280px] flex-1 overflow-y-auto p-5">
          {activeTab === "repo" && (
            <div className="space-y-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative flex-1">
                  <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Filter repository documents by filename or path..."
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-800 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs">
                    {["all", "txt", "pdf"].map((ext) => (
                      <button
                        key={ext}
                        type="button"
                        onClick={() => setTypeFilter(ext)}
                        className={`rounded-md px-2.5 py-1 font-semibold uppercase transition ${
                          typeFilter === ext
                            ? "bg-white text-indigo-700 shadow-sm"
                            : "text-slate-500 hover:text-slate-800"
                        }`}
                      >
                        {ext}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={onRefreshRepo}
                    disabled={repoLoading}
                    title="Refresh repository documents"
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                  >
                    {repoLoading ? (
                      <SpinnerIcon className="h-3.5 w-3.5" />
                    ) : (
                      <RefreshIcon className="h-3.5 w-3.5" />
                    )}
                    Refresh
                  </button>
                </div>
              </div>

              {repoLoading ? (
                <div className="flex items-center justify-center py-12 text-sm text-slate-500">
                  <SpinnerIcon className="mr-2 h-4 w-4 text-indigo-600" />
                  Scanning backend data directory...
                </div>
              ) : filteredRepoDocs.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 py-10 text-center">
                  <FolderIcon className="mx-auto h-8 w-8 text-slate-300" />
                  <p className="mt-2 text-sm font-medium text-slate-600">
                    {repoDocuments.length === 0
                      ? "No repository documents found (or backend offline)."
                      : "No files match your filter."}
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
                  {filteredRepoDocs.map((doc) => {
                    const ext = (doc.type || getFileExtension(doc.name)).toUpperCase();
                    return (
                      <div
                        key={doc.path || doc.name}
                        className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-slate-50/70"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                            <FileTextIcon className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-slate-800">
                              {doc.name}
                            </p>
                            {doc.path && (
                              <p className="truncate text-[11px] text-slate-400">
                                {doc.path}
                              </p>
                            )}
                          </div>
                        </div>

                        <span
                          className={`shrink-0 rounded-md px-2 py-0.5 text-[11px] font-bold uppercase ${
                            ext === "PDF"
                              ? "bg-rose-50 text-rose-700 ring-1 ring-rose-200"
                              : "bg-teal-50 text-teal-700 ring-1 ring-teal-200"
                          }`}
                        >
                          {ext || "TXT"}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === "staged" && (
            <div className="space-y-4">
              <div
                onDragOver={(event) => {
                  event.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`cursor-pointer rounded-xl border-2 border-dashed p-6 text-center transition ${
                  isDragging
                    ? "border-indigo-500 bg-indigo-50/60"
                    : "border-slate-200 bg-slate-50/60 hover:border-indigo-300 hover:bg-indigo-50/30"
                }`}
              >
                <UploadCloudIcon className="mx-auto h-7 w-7 text-indigo-500" />
                <p className="mt-2 text-sm font-semibold text-slate-800">
                  Drop PDF or TXT files here, or click to browse
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Supports .pdf and .txt documents up to 10 MB each
                </p>
              </div>

              {stagedFiles.length > 0 && (
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Ready to Index ({stagedFiles.length})
                    </span>
                    <button
                      type="button"
                      onClick={onClearStagedFiles}
                      disabled={busy}
                      className="text-xs font-medium text-rose-600 hover:text-rose-700 disabled:opacity-50"
                    >
                      Clear queue
                    </button>
                  </div>

                  <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
                    {stagedFiles.map((file, index) => (
                      <li
                        key={`${file.name}-${file.size}-${index}`}
                        className="flex items-center justify-between gap-3 px-4 py-2.5"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <FileTextIcon className="h-4 w-4 shrink-0 text-indigo-500" />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-slate-800">
                              {file.name}
                            </p>
                            <p className="text-[11px] text-slate-400">
                              {formatBytes(file.size)} •{" "}
                              {getFileExtension(file.name).toUpperCase() || "FILE"}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveStagedFile(index)}
                          disabled={busy}
                          aria-label={`Remove ${file.name}`}
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                        >
                          <TrashIcon className="h-4 w-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {activeTab === "indexed" && (
            <div>
              {indexedFiles.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 py-10 text-center">
                  <DatabaseIcon className="mx-auto h-8 w-8 text-slate-300" />
                  <p className="mt-2 text-sm font-medium text-slate-600">
                    No documents indexed in this session yet.
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Click &ldquo;Build Knowledge Base&rdquo; below to embed and index documents.
                  </p>
                </div>
              ) : (
                <ul className="space-y-3">
                  {indexedFiles.map((doc, index) => (
                    <li
                      key={`${doc.name}-${index}`}
                      className="rounded-xl border border-slate-200 bg-white p-3.5"
                    >
                      <div className="flex items-center justify-between gap-3 text-sm">
                        <span className="truncate font-medium text-slate-800">
                          {doc.name}
                        </span>
                        <span className="shrink-0 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 ring-1 ring-amber-200">
                          {doc.chunks} chunks
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-teal-500 transition-all"
                          style={{ width: `${(doc.chunks / maxChunks) * 100}%` }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-5 py-3.5">
          <p className="text-xs text-slate-500">
            Press <kbd className="rounded border border-slate-300 bg-white px-1.5 py-0.5 font-semibold text-slate-600">Esc</kbd> to close or <kbd className="rounded border border-slate-300 bg-white px-1.5 py-0.5 font-semibold text-slate-600">F</kbd> anytime to toggle explorer
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onBuild();
              }}
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              {busyType === "build" ? (
                <SpinnerIcon className="h-3.5 w-3.5" />
              ) : (
                <DatabaseIcon className="h-3.5 w-3.5" />
              )}
              {busyType === "build" ? "Building..." : "Build Knowledge Base"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
