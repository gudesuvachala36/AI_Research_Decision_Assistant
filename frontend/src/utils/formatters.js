/**
 * Extract readable answer text from string, array, or object payloads.
 */
export function extractAnswer(answer) {
  if (typeof answer === "string") {
    return answer;
  }

  if (Array.isArray(answer)) {
    return answer
      .map((item) => {
        if (typeof item === "string") return item;
        if (item && typeof item === "object" && typeof item.text === "string") {
          return item.text;
        }
        return "";
      })
      .filter(Boolean)
      .join("\n\n");
  }

  if (answer && typeof answer === "object") {
    if (typeof answer.answer === "string") return answer.answer;
    if (Array.isArray(answer.answer)) return extractAnswer(answer.answer);
    if (typeof answer.text === "string") return answer.text;
  }

  return "No readable answer was returned.";
}

export function cleanMarkdown(text) {
  if (typeof text !== "string") return "";
  return text.replace(/\\([*`_[\]#])/g, "$1");
}

export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatTime(isoString) {
  try {
    return new Date(isoString).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export function getFileExtension(filename = "") {
  const idx = filename.lastIndexOf(".");
  if (idx === -1) return "";
  return filename.slice(idx + 1).toLowerCase();
}
