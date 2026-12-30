import net from "node:net";

const BLOCKED_HOSTNAMES = new Set(["localhost", "127.0.0.1", "::1", "0.0.0.0", "metadata.google.internal"]);

function isPrivateIpv4(ip: string): boolean {
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return false;
  const [a, b] = parts as [number, number, number, number];
  if (a === 10) return true;
  if (a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 0) return true;
  return false;
}

export function validateExternalUrl(rawUrl: string): { allowed: boolean; reason?: string } {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { allowed: false, reason: "Invalid URL syntax." };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { allowed: false, reason: `Disallowed protocol: ${parsed.protocol}` };
  }

  const host = parsed.hostname.toLowerCase();
  if (BLOCKED_HOSTNAMES.has(host)) {
    return { allowed: false, reason: `SSRF guard blocked internal hostname: ${host}` };
  }

  if (net.isIPv4(host) && isPrivateIpv4(host)) {
    return { allowed: false, reason: `SSRF guard blocked private IPv4 address: ${host}` };
  }

  if (net.isIPv6(host) && (host === "::1" || host.startsWith("fe80:") || host.startsWith("fc") || host.startsWith("fd"))) {
    return { allowed: false, reason: `SSRF guard blocked private IPv6 address: ${host}` };
  }

  const extraDenied = (process.env.BROWSER_DENIED_DOMAINS || "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  if (extraDenied.some((d) => host === d || host.endsWith(`.${d}`))) {
    return { allowed: false, reason: `Domain denied by BROWSER_DENIED_DOMAINS: ${host}` };
  }

  return { allowed: true };
}

export function normalizeMcpToolName(slug: string, toolName: string): string {
  const cleanSlug = slug.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
  const cleanTool = toolName.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
  return `mcp__${cleanSlug}__${cleanTool}`;
}
