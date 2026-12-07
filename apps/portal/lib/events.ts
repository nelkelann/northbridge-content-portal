// Shared (client + server) types for the streamed pre-check protocol.
import type { PrecheckResult } from "./schema";

export type Redaction = { scope: "field" | "term"; target: string; classification: string; reason: string };

export type Stage = "redact" | "model" | "getRequestContext" | "getApprovedLanguage" | "audit";
export type Side = "vercel" | "northbridge";

export const STAGE_META: Record<Stage, { label: string; side: Side; endpoint: string }> = {
  redact: { label: "Redact draft", side: "northbridge", endpoint: "POST /api/redact" },
  model: { label: "Model loop", side: "vercel", endpoint: "AI Gateway" },
  getRequestContext: { label: "getRequestContext", side: "northbridge", endpoint: "GET /api/requests/:id" },
  getApprovedLanguage: { label: "getApprovedLanguage", side: "northbridge", endpoint: "GET /api/rules" },
  audit: { label: "Write audit record", side: "northbridge", endpoint: "POST /api/audit" },
};

export type Span = { stage: Stage; startMs: number; durationMs: number; ok: boolean };

export type ToolTrace = {
  name: string;
  input: Record<string, unknown>;
  ok: boolean;
  durationMs: number;
  redactions: Redaction[];
  summary: string;
};

export type ModelAttempt = { model: string; provider: string | null; ok: boolean; statusCode: number | null };

export type Governance = {
  modelRequested: string;
  fallbackModels: string[];
  modelUsed: string | null;
  provider: string | null;
  providerOrder: string[] | null;
  providerPolicy: "bedrock-only" | "bedrock-preferred";
  policyBlocked: string[];
  simulatedOutage: boolean;
  /** Gateway routing attempts for the first model call; later steps follow the same route unless `routeChanged`. */
  attempts: ModelAttempt[];
  routeChanged: boolean;
  cost: { inferenceUsd: number; reportingUsd: number; totalUsd: number } | null;
  generationIds: string[];
  tags: string[];
  latencyMs: number;
  modelLatencyMs: number;
  inputTokens: number | null;
  outputTokens: number | null;
  totalTokens: number | null;
  steps: number;
  spans: Span[];
  toolCalls: ToolTrace[];
  redactions: Array<Redaction & { stage: string }>;
  redactedDraft: string;
  draftSha256: string;
  guardrails: string[];
  auditId: number | null;
  auditError: string | null;
};

// DECISION: a tiny NDJSON event protocol instead of AI SDK UI streams. The UI
// needs pipeline progress (boundary hops), not token-by-token text, and plain
// newline-delimited JSON is trivial to produce, parse and debug with curl.
export type PrecheckEvent =
  | { type: "stage"; stage: Stage; status: "start" }
  | { type: "stage"; stage: Stage; status: "done" | "error"; durationMs: number; detail: string; redactions?: Redaction[] }
  | { type: "context"; request: Record<string, unknown> }
  | { type: "result"; result: PrecheckResult; governance: Governance }
  | { type: "error"; message: string };
