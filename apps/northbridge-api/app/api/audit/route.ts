import { unauthorized } from "@/lib/auth";
import { db } from "@/lib/db";

// Append-only: there is deliberately no update or delete endpoint.
export async function POST(req: Request) {
  const denied = unauthorized(req);
  if (denied) return denied;

  const b = await req.json().catch(() => null);
  if (!b || typeof b.requestId !== "string" || typeof b.draftSha256 !== "string" || typeof b.verdict !== "string") {
    return Response.json({ error: "requestId, draftSha256 and verdict are required" }, { status: 400 });
  }
  const sql = db();
  const [row] = await sql`
    INSERT INTO audit_log (request_id, draft_sha256, redacted_draft, verdict, flags, model_requested, model_used,
                           latency_ms, input_tokens, output_tokens, tool_calls, redactions,
                           cost_usd, provider, model_attempts, generation_ids)
    VALUES (${b.requestId}, ${b.draftSha256}, ${b.redactedDraft ?? ""}, ${b.verdict}, ${JSON.stringify(b.flags ?? [])},
            ${b.modelRequested ?? "unknown"}, ${b.modelUsed ?? null}, ${b.latencyMs ?? null}, ${b.inputTokens ?? null},
            ${b.outputTokens ?? null}, ${JSON.stringify(b.toolCalls ?? [])}, ${JSON.stringify(b.redactions ?? [])},
            ${b.costUsd ?? null}, ${b.provider ?? null}, ${JSON.stringify(b.modelAttempts ?? [])},
            ${Array.isArray(b.generationIds) ? b.generationIds.map(String) : []})
    RETURNING id, created_at
  `;
  return Response.json({ auditId: Number(row.id), createdAt: row.created_at }, { status: 201 });
}

// Lets a reviewer confirm runs are recorded. Returns metadata only, no draft text.
export async function GET(req: Request) {
  const denied = unauthorized(req);
  if (denied) return denied;
  const sql = db();
  const rows = await sql`
    SELECT id, created_at, request_id, verdict, jsonb_array_length(flags) AS flag_count, model_used, provider, cost_usd, latency_ms
    FROM audit_log ORDER BY id DESC LIMIT 20
  `;
  return Response.json({ entries: rows });
}
