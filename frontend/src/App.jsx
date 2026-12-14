import { useCallback, useEffect, useRef, useState } from "react";
import FileExplorerModal from "./components/FileExplorerModal";
import {
  CheckIcon,
  CloseIcon,
  FolderIcon,
  MenuIcon,
  SendIcon,
  SpinnerIcon,
  TrashIcon,
} from "./components/Icons";
import MetricsBar from "./components/MetricsBar";
import ResearchThread from "./components/ResearchThread";
import Sidebar from "./components/Sidebar";
import {
  askQuestion,
  buildKnowledgeBase,
  checkHealth,
  fetchDocuments,
  uploadDocument,
} from "./services/api";
import { extractAnswer, getFileExtension } from "./utils/formatters";

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ALLOWED_EXTENSIONS = new Set(["pdf", "txt"]);

export default function App() {
  const [sessionId, setSessionId] = useState(() => crypto.randomUUID());

  const [apiStatus, setApiStatus] = useState("checking");
  const [repoDocuments, setRepoDocuments] = useState([]);
  const [repoLoading, setRepoLoading] = useState(true);

  const [stagedFiles, setStagedFiles] = useState([]);
  const [indexedFiles, setIndexedFiles] = useState([]);
  const [totals, setTotals] = useState({ documents: 0, chunks: 0 });

  const [question, setQuestion] = useState("");
  const [history, setHistory] = useState([]);

  const [busy, setBusy] = useState(false);
  const [busyType, setBusyType] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [explorerOpen, setExplorerOpen] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const questionInputRef = useRef(null);
  const threadEndRef = useRef(null);

  const loadHealthAndDocs = useCallback(async () => {
    setApiStatus("checking");
    setRepoLoading(true);
    try {
      await checkHealth();
      setApiStatus("online");
      const docData = await fetchDocuments();
      setRepoDocuments(Array.isArray(docData.documents) ? docData.documents : []);
    } catch {
      setApiStatus("offline");
    } finally {
      setRepoLoading(false);
    }
  }, []);

  const refreshRepoOnly = useCallback(async () => {
    setRepoLoading(true);
    try {
      const docData = await fetchDocuments();
      setRepoDocuments(Array.isArray(docData.documents) ? docData.documents : []);
      setApiStatus("online");
    } catch (err) {
      setApiStatus("offline");
      setError(err.message);
    } finally {
      setRepoLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      try {
        await checkHealth();
        if (cancelled) return;
        setApiStatus("online");
        const docData = await fetchDocuments();
        if (cancelled) return;
        setRepoDocuments(Array.isArray(docData.documents) ? docData.documents : []);
      } catch {
        if (!cancelled) {
          setApiStatus("offline");
        }
      } finally {
        if (!cancelled) {
          setRepoLoading(false);
        }
      }
    }

    init();
    return () => {
      cancelled = true;
    };
  }, []);

  // Global keyboard shortcut: press 'F' to toggle File Explorer
  useEffect(() => {
    function handleKeyDown(event) {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target;
      const tagName = target?.tagName?.toUpperCase();
      if (
        tagName === "INPUT" ||
        tagName === "TEXTAREA" ||
        tagName === "SELECT" ||
        target?.isContentEditable
      ) {
        return;
      }

      if (event.key === "f" || event.key === "F") {
        event.preventDefault();
        setExplorerOpen((prev) => !prev);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  function handleAddFiles(incomingFiles) {
    const rejections = [];
    const accepted = [];

    for (const file of incomingFiles) {
      const ext = getFileExtension(file.name);
      if (!ALLOWED_EXTENSIONS.has(ext)) {
        rejections.push(`${file.name}: Only .pdf and .txt files are supported.`);
        continue;
      }
      if (file.size === 0) {
        rejections.push(`${file.name}: File is empty.`);
        continue;
      }
      if (file.size > MAX_FILE_SIZE) {
        rejections.push(`${file.name}: Exceeds 10 MB size limit.`);
        continue;
      }
      accepted.push(file);
    }

    if (accepted.length > 0) {
      setStagedFiles((prev) => {
        const existingKeys = new Set(prev.map((f) => `${f.name}:${f.size}`));
        const unique = accepted.filter(
          (f) => !existingKeys.has(`${f.name}:${f.size}`)
        );
        return [...prev, ...unique];
      });
      setSuccess(`${accepted.length} file(s) staged. Click Build Knowledge Base to index.`);
    }

    if (rejections.length > 0) {
      setError(rejections.join("\n"));
    }
  }

  function handleRemoveStagedFile(index) {
    setStagedFiles((prev) => prev.filter((_, idx) => idx !== index));
  }

  function handleClearStagedFiles() {
    setStagedFiles([]);
  }

  async function handleBuild() {
    setBusy(true);
    setBusyType("build");
    setError("");
    setSuccess("");

    const failedFiles = [];

    try {
      for (const file of stagedFiles) {
        try {
          await uploadDocument(sessionId, file);
        } catch (err) {
          failedFiles.push(`${file.name}: ${err.message}`);
        }
      }

      setStagedFiles([]);

      const data = await buildKnowledgeBase(sessionId);

      const list = Array.isArray(data.files)
        ? data.files.map((doc) => ({
            name: doc.name ?? doc.source ?? "document",
            chunks: Number(doc.chunks || 0),
          }))
        : [];

      const documents = Number(data.documents ?? list.length);
      const chunks = Number(
        data.chunks ?? list.reduce((sum, doc) => sum + doc.chunks, 0)
      );

      setIndexedFiles(list);
      setTotals({ documents, chunks });
      setApiStatus("online");
      setSuccess(
        `Knowledge base ready: ${documents} document(s) indexed across ${chunks} chunks.`
      );
    } catch (err) {
      failedFiles.push(err.message);
    } finally {
      if (failedFiles.length > 0) {
        setError(failedFiles.join("\n"));
      }
      setBusy(false);
      setBusyType("");
    }
  }

  async function submitQuestion(promptText) {
    const trimmed = promptText.trim();
    if (!trimmed) {
      setError("Enter a question to ask the assistant.");
      return;
    }

    setBusy(true);
    setBusyType("ask");
    setError("");
    setSuccess("");

    try {
      const data = await askQuestion(sessionId, trimmed);

      if (!data || typeof data !== "object") {
        throw new Error("The backend returned an empty response.");
      }

      if (typeof data.answer !== "string" || !data.answer.trim()) {
        throw new Error(
          "No answer was returned. Check the backend terminal for details."
        );
      }

      const newEntry = {
        id: crypto.randomUUID(),
        question: trimmed,
        answer: extractAnswer(data.answer),
        sources: Array.isArray(data.sources) ? data.sources : [],
        timestamp: new Date().toISOString(),
      };

      setHistory((prev) => [...prev, newEntry]);
      setQuestion("");
      setTimeout(() => {
        threadEndRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 60);
    } catch (err) {
      setError(err?.message || "Something went wrong while generating the answer.");
    } finally {
      setBusy(false);
      setBusyType("");
    }
  }

  function handleFormSubmit(event) {
    event.preventDefault();
    submitQuestion(question);
  }

  function handleNewSession() {
    setSessionId(crypto.randomUUID());
    setStagedFiles([]);
    setIndexedFiles([]);
    setTotals({ documents: 0, chunks: 0 });
    setHistory([]);
    setQuestion("");
    setError("");
    setSuccess("Started a fresh research session.");
  }

  const hasKnowledgeBase = totals.documents > 0;

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <Sidebar
        sessionId={sessionId}
        stagedFiles={stagedFiles}
        onAddFiles={handleAddFiles}
        onRemoveStagedFile={handleRemoveStagedFile}
        onClearStagedFiles={handleClearStagedFiles}
        indexedFiles={indexedFiles}
        repoCount={repoDocuments.length}
        onBuild={handleBuild}
        onOpenExplorer={() => setExplorerOpen(true)}
        onNewSession={handleNewSession}
        busy={busy}
        busyType={busyType}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur-md sm:px-8">
          <div className="mx-auto flex max-w-4xl items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(true)}
                aria-label="Open sidebar"
                className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              >
                <MenuIcon className="h-4 w-4" />
              </button>

              <div className="min-w-0">
                <h1 className="truncate text-base font-bold text-slate-900 sm:text-lg">
                  AI Research &amp; Decision Assistant
                </h1>
                <p className="hidden truncate text-xs text-slate-500 sm:block">
                  Grounded RAG analysis across business &amp; strategy documents
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {history.length > 0 && (
                <button
                  type="button"
                  onClick={() => setHistory([])}
                  disabled={busy}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  <TrashIcon className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Clear Thread</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setExplorerOpen(true)}
                className="inline-flex items-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
              >
                <FolderIcon className="h-3.5 w-3.5" />
                <span>File Explorer</span>
                <kbd className="hidden rounded border border-indigo-200 bg-white px-1.5 py-0.5 text-[10px] font-bold text-indigo-700 sm:inline-block">
                  F
                </kbd>
              </button>
            </div>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 px-4 py-6 sm:px-8">
          <div className="mx-auto max-w-4xl space-y-6">
            {/* Alerts */}
            {success && (
              <div
                role="status"
                className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800 sm:text-sm"
              >
                <div className="flex items-center gap-2.5">
                  <CheckIcon className="h-4 w-4 shrink-0 text-emerald-600" />
                  <p>{success}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSuccess("")}
                  aria-label="Dismiss message"
                  className="rounded p-1 text-emerald-600 hover:bg-emerald-100"
                >
                  <CloseIcon className="h-4 w-4" />
                </button>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="flex items-start justify-between gap-3 whitespace-pre-wrap rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 sm:text-sm"
              >
                <p className="min-w-0 flex-1 leading-5">{error}</p>
                <button
                  type="button"
                  onClick={() => setError("")}
                  aria-label="Dismiss error"
                  className="rounded p-1 text-rose-600 hover:bg-rose-100"
                >
                  <CloseIcon className="h-4 w-4" />
                </button>
              </div>
            )}

            <MetricsBar
              apiStatus={apiStatus}
              repoCount={repoDocuments.length}
              documentCount={totals.documents}
              chunkCount={totals.chunks}
              indexedFiles={indexedFiles}
              onRetryHealth={loadHealthAndDocs}
              onOpenExplorer={() => setExplorerOpen(true)}
            />

            <ResearchThread
              history={history}
              hasKnowledgeBase={hasKnowledgeBase}
              busy={busy}
              onSelectPrompt={(prompt) => {
                setQuestion(prompt);
                submitQuestion(prompt);
              }}
              onBuild={handleBuild}
            />

            <div ref={threadEndRef} />
          </div>
        </main>

        {/* Sticky Question Composer */}
        <footer className="sticky bottom-0 z-20 border-t border-slate-200 bg-white/95 px-4 py-3.5 backdrop-blur-md sm:px-8">
          <form
            onSubmit={handleFormSubmit}
            className="mx-auto flex max-w-4xl items-center gap-2.5"
          >
            <input
              ref={questionInputRef}
              id="research-question"
              type="text"
              maxLength={2000}
              value={question}
              disabled={busy || !hasKnowledgeBase}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder={
                hasKnowledgeBase
                  ? "Ask a research question across your indexed documents..."
                  : "Build the knowledge base first to unlock research questions..."
              }
              className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:opacity-60"
            />

            <button
              type="submit"
              disabled={busy || !question.trim() || !hasKnowledgeBase}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-indigo-200 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            >
              {busyType === "ask" ? (
                <>
                  <SpinnerIcon className="h-4 w-4" />
                  <span className="hidden sm:inline">Analyzing...</span>
                </>
              ) : (
                <>
                  <SendIcon className="h-4 w-4" />
                  <span>Ask</span>
                </>
              )}
            </button>
          </form>
        </footer>
      </div>

      <FileExplorerModal
        isOpen={explorerOpen}
        onClose={() => setExplorerOpen(false)}
        repoDocuments={repoDocuments}
        repoLoading={repoLoading}
        onRefreshRepo={refreshRepoOnly}
        stagedFiles={stagedFiles}
        onAddFiles={handleAddFiles}
        onRemoveStagedFile={handleRemoveStagedFile}
        onClearStagedFiles={handleClearStagedFiles}
        indexedFiles={indexedFiles}
        onBuild={handleBuild}
        busy={busy}
        busyType={busyType}
      />
    </div>
  );
}
