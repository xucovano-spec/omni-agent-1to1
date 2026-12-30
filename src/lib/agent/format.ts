/**
 * Normalizes agent responses so raw markdown asterisks (* / **) and backticks
 * never leak into the UI. Converts markdown list markers into clean round bullets (•).
 */
export function sanitizeAgentText(raw: string): string {
  if (!raw) return "";

  const normalized = raw
    .replace(/\r\n/g, "\n")
    // Convert bold/italic wrappers without losing the inner text
    .replace(/\*\*\*([^*\n]+)\*\*\*/g, "$1")
    .replace(/\*\*([^*\n]+)\*\*/g, "$1")
    .replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s).,!?:;]|$)/g, "$1$2")
    // Remove inline markdown backticks while preserving inner label
    .replace(/`([^`\n]+)`/g, "$1")
    // Convert line-leading markdown bullets (* , - , + , ◦ ) to clean •
    .split("\n")
    .map((line) => {
      const trimmed = line.replace(/^(\s*)[*\-+◦]\s+/, "$1• ");
      const noHeading = trimmed.replace(/^\s*#{1,6}\s+/, "");
      // Strip any stray remaining asterisk characters
      return noHeading.replace(/\*/g, "");
    })
    .join("\n")
    // Clean excess empty lines
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return normalized;
}
