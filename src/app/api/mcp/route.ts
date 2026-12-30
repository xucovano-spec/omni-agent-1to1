import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb, listMcpServers } from "@/db";
import { createPkcePair, encryptSecret, sha256Hex } from "@/lib/crypto";
import { validateExternalUrl } from "@/lib/security/ssrf";

const AddMcpSchema = z.object({
  dotId: z.string().default("dot-primary"),
  name: z.string().min(2).max(80),
  endpointUrl: z.string().url(),
  transport: z.enum(["STREAMABLE_HTTP", "LEGACY_SSE", "STDIO_LOCAL"]).default("STREAMABLE_HTTP"),
  authMode: z.enum(["NONE", "BEARER", "OAUTH2"]).default("OAUTH2"),
  trustLevel: z.enum(["AUTO_ALLOW", "PRE_APPROVED_RULE", "ASK_FIRST", "HAND_BACK_TO_USER"]).default("ASK_FIRST"),
});

export async function GET() {
  return NextResponse.json({ mcpServers: listMcpServers() });
}

export async function POST(request: Request) {
  const parsed = AddMcpSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const ssrfCheck = validateExternalUrl(parsed.data.endpointUrl);
  if (!ssrfCheck.allowed) {
    return NextResponse.json({ error: ssrfCheck.reason }, { status: 403 });
  }

  const db = getDb();
  const slug = parsed.data.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40) + `-${Date.now().toString(36).slice(-4)}`;
  const id = `mcp-${slug}`;

  db.prepare(
    `INSERT INTO mcp_servers (id, owner_id, dot_id, name, slug, transport, endpoint_url, protocol_version, auth_mode, cached_tools_json, trust_level, enabled, connected)
     VALUES (?, 'owner-local', ?, ?, ?, ?, ?, '2026-07-28', ?, '[]', ?, 1, ?)`
  ).run(
    id,
    parsed.data.dotId,
    parsed.data.name,
    slug,
    parsed.data.transport,
    parsed.data.endpointUrl,
    parsed.data.authMode,
    parsed.data.trustLevel,
    parsed.data.authMode === "NONE" ? 1 : 0
  );

  let oauthChallenge: { codeChallenge: string; state: string; resourceUri: string } | null = null;
  if (parsed.data.authMode === "OAUTH2") {
    const pkce = createPkcePair();
    db.prepare(
      `INSERT INTO oauth_connections (id, owner_id, mcp_server_id, issuer_url, authorization_endpoint, token_endpoint, client_id, resource_uri, scopes, pkce_state_hash, code_verifier_enc, status, updated_at)
       VALUES (?, 'owner-local', ?, ?, ?, ?, ?, ?, 'mcp:read mcp:write', ?, ?, 'PENDING', ?)`
    ).run(
      `oauth-${id}`,
      id,
      new URL(parsed.data.endpointUrl).origin,
      `${new URL(parsed.data.endpointUrl).origin}/oauth/authorize`,
      `${new URL(parsed.data.endpointUrl).origin}/oauth/token`,
      "omni-agent-client",
      parsed.data.endpointUrl,
      sha256Hex(pkce.state),
      encryptSecret(pkce.codeVerifier),
      new Date().toISOString()
    );
    oauthChallenge = {
      codeChallenge: pkce.codeChallenge,
      state: pkce.state,
      resourceUri: parsed.data.endpointUrl,
    };
  }

  return NextResponse.json(
    { mcpServers: listMcpServers(parsed.data.dotId), addedId: id, oauthChallenge },
    { status: 201 }
  );
}
