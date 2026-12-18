const RAW_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "https://ai-research-decision-api-2026.azurewebsites.net";

export const API_URL = RAW_BASE_URL.replace(/\/+$/, "");

async function apiRequest(path, options = {}) {
  let response;
  try {
    response = await fetch(`${API_URL}${path}`, options);
  } catch {
    throw new Error(
      `Unable to connect to the backend at ${API_URL}. Make sure FastAPI is running.`
    );
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const detail =
      typeof data?.detail === "string"
        ? data.detail
        : "Something went wrong. Please try again.";
    throw new Error(detail);
  }

  return data;
}

export function checkHealth() {
  return apiRequest("/health");
}

export function fetchDocuments() {
  return apiRequest("/documents");
}

export function uploadDocument(sessionId, file) {
  const formData = new FormData();
  formData.append("session_id", sessionId);
  formData.append("file", file);

  return apiRequest("/upload", {
    method: "POST",
    body: formData,
  });
}

export function buildKnowledgeBase(sessionId) {
  return apiRequest("/build", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ session_id: sessionId }),
  });
}

export function askQuestion(sessionId, question) {
  return apiRequest("/ask", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      session_id: sessionId,
      question: question.trim(),
    }),
  });
}
