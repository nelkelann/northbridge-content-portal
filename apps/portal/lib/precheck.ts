import "server-only";
import { createHash } from "node:crypto";
import { generateText, isStepCount, Output, tool } from "ai";
import { z } from "zod";
import { northbridge, type Redaction } from "./northbridge";
import { precheckSchema, type PrecheckResult } from "./schema";

// DECISION: model and fallbacks come from env vars so ops can swap models
// (or pin a cheaper one) without a code change. Defaults are gateway model strings.
const MODEL = process.env.AI_MODEL ?? "anthropic/claude-sonnet-5.5";
const FALLBACK_MODELS = (process.env.AI_FALLBACK_MODELS ?? "anthropic/claude-haiku-5.5,google/gemini-3.5-flash")
  .split(",")
  .map((m) => m.trim())
  .filter(Boolean);

export type ToolTrace = {
  name: string;
  input: Record<string, unknown>;
  ok: boolean;
  durationMs: number;
  redactions: Redaction[];
  summary: string;
};

export type Governance = {
  modelRequested: string;
  fallbackModels: string[];
  modelUsed: string | null;
  provider: string | null;
  latencyMs: number;
  modelLatencyMs: number;
  inputTokens: number | null;
  outputTokens: number | null;
  totalTokens: number | null;
  steps: number;
  toolCalls: ToolTrace[];
  redactions: Array<Redaction & { stage: string }>;
  redactedDraft: string;
  guardrails: string[];
  auditId: number | null;
  auditError: string | null;
};

const SYSTEM = `You are Northbridge Capital's marketing-compliance pre-check assistant.
You review a draft piece of financial promotion before it goes to the formal compliance team.

Process, in order:
1. Call getRequestContext with the Workfront request ID to learn the channel and audience.
2. Call getApprovedLanguage with that channel to load the rules that apply.
3. Check the draft against EVERY returned rule. Only cite rule IDs that the tool returned.

Rules for flags:
- Quote the offending excerpt verbatim from the draft. For a missing required disclosure use "(missing)"
  and put the exact required_text in suggestedRewrite.
- Respect each rule's own scope (e.g. a retail-only rule does not apply to institutional audiences).
- Use the severity defined by the rule.
- Placeholders like [REDACTED:CLIENT] or [REDACTED:FIGURE] mean the writer referenced restricted information
  that was removed before you saw it. Treat that as a confidentiality issue if a rule covers it. Never guess the original value.
- Do not invent problems. A compliant draft should get zero flags and verdict "pass".
Verdict: "fail" if any flag is high or medium severity, otherwise "pass".`;

export async function runPrecheck(requestId: string, draft: string) {
  const started = performance.now();
  const toolCalls: ToolTrace[] = [];
  const guardrails: string[] = [];
  let ruleIds = new Set<string>();

  // 1. Boundary redaction of free text. The model only ever receives the redacted draft.
  const draftSha256 = createHash("sha256").update(draft).digest("hex");
  const redacted = await northbridge.redact(draft);
  const redactions: Governance["redactions"] = redacted.redactions.map((r) => ({ ...r, stage: "draft text" }));

  // DECISION: tool executes are thin wrappers over the customer API. The tools
  // are the ONLY way the model gets customer data, so every call is traced here
  // for the Governance panel and the audit log.
  async function traced<T>(name: string, input: Record<string, unknown>, fn: () => Promise<T>, describe: (r: T) => { summary: string; redactions: Redaction[] }) {
    const t0 = performance.now();
    try {
      const result = await fn();
      const d = describe(result);
      toolCalls.push({ name, input, ok: true, durationMs: Math.round(performance.now() - t0), ...d });
      redactions.push(...d.redactions.map((r) => ({ ...r, stage: `${name} response` })));
      return result;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      toolCalls.push({ name, input, ok: false, durationMs: Math.round(performance.now() - t0), redactions: [], summary: message });
      // Returned to the model as data so it can report the failure rather than crash the loop.
      return { error: message } as T;
    }
  }

  const tools = {
    getRequestContext: tool({
      description: "Fetch the Workfront request (campaign, audience, channel, status) from the Northbridge API layer.",
      inputSchema: z.object({ requestId: z.string().describe("Workfront request ID, e.g. WF-10421") }),
      execute: ({ requestId }) =>
        traced("getRequestContext", { requestId }, () => northbridge.getRequest(requestId), (r) => ({
          summary: `${r.request.id}: ${r.request.channel} / ${r.request.audience} / ${r.request.status}`,
          redactions: r.redactions,
        })),
    }),
    getApprovedLanguage: tool({
      description: "Fetch the approved-language rules that apply to a channel (includes rules for all channels).",
      inputSchema: z.object({ channel: z.enum(["email", "social", "web"]) }),
      execute: ({ channel }) =>
        traced("getApprovedLanguage", { channel }, () => northbridge.getRules(channel), (r) => {
          ruleIds = new Set(r.rules.map((rule) => rule.id));
          return { summary: `${r.rules.length} rules: ${[...ruleIds].join(", ")}`, redactions: r.redactions };
        }),
    }),
  };

  const t0 = performance.now();
  let result;
  try {
    result = await generateText({
      model: MODEL,
      system: SYSTEM,
      prompt: `Workfront request ID: ${requestId.toUpperCase()}\n\nDraft to review:\n"""\n${redacted.text}\n"""`,
      tools,
      output: Output.object({ schema: precheckSchema }),
      // Two tool steps + one structured-output step, with headroom for a retry.
      stopWhen: isStepCount(6),
      temperature: 0,
      // DECISION: model fallback is a one-line gateway option rather than app code.
      providerOptions: { gateway: { models: FALLBACK_MODELS } },
    });
  } catch (err) {
    // DECISION: failed runs are part of the regulatory record too. Best-effort 'error' audit row, then surface the original error.
    await northbridge
      .writeAudit({
        requestId: requestId.toUpperCase(),
        draftSha256,
        redactedDraft: redacted.text,
        verdict: "error",
        modelRequested: MODEL,
        latencyMs: Math.round(performance.now() - started),
        toolCalls: toolCalls.map(({ name, input, ok, durationMs }) => ({ name, input, ok, durationMs })),
        redactions,
      })
      .catch(() => {});
    throw err;
  }
  const modelLatencyMs = Math.round(performance.now() - t0);

  // 2. Deterministic guardrails over the model output. The model proposes; code enforces the contract.
  const output: PrecheckResult = { ...result.output, flags: [...result.output.flags] };
  const rulesLoaded = ruleIds.size > 0;
  if (!rulesLoaded) {
    // DECISION: fail closed. A "pass" that was never checked against the rules library is worse than no answer.
    guardrails.push("Model did not load the rules library; result marked fail.");
    output.verdict = "fail";
  } else {
    const unknown = output.flags.filter((f) => !ruleIds.has(f.ruleId));
    if (unknown.length) {
      output.flags = output.flags.filter((f) => ruleIds.has(f.ruleId));
      guardrails.push(`Dropped ${unknown.length} flag(s) citing rule IDs not in the library: ${unknown.map((f) => f.ruleId).join(", ")}`);
    }
    // DECISION: the verdict is derived from severities, not trusted from the model, so it can't contradict its own flags.
    const expected = output.flags.some((f) => f.severity !== "low") ? "fail" : "pass";
    if (output.verdict !== expected) {
      guardrails.push(`Verdict corrected from ${output.verdict} to ${expected} to match flag severities.`);
      output.verdict = expected;
    }
  }

  const gatewayMeta = result.providerMetadata?.gateway as { routing?: { finalProvider?: string; resolvedProvider?: string } } | undefined;
  const governance: Governance = {
    modelRequested: MODEL,
    fallbackModels: FALLBACK_MODELS,
    modelUsed: result.response?.modelId ?? null,
    provider: gatewayMeta?.routing?.finalProvider ?? gatewayMeta?.routing?.resolvedProvider ?? null,
    latencyMs: 0,
    modelLatencyMs,
    inputTokens: result.totalUsage.inputTokens ?? null,
    outputTokens: result.totalUsage.outputTokens ?? null,
    totalTokens: result.totalUsage.totalTokens ?? null,
    steps: result.steps.length,
    toolCalls,
    redactions,
    redactedDraft: redacted.text,
    guardrails,
    auditId: null,
    auditError: null,
  };

  // 3. Regulatory record, written by the customer's API into the customer's database.
  governance.latencyMs = Math.round(performance.now() - started);
  try {
    const audit = await northbridge.writeAudit({
      requestId: requestId.toUpperCase(),
      draftSha256,
      redactedDraft: redacted.text,
      verdict: output.verdict,
      flags: output.flags,
      modelRequested: MODEL,
      modelUsed: governance.modelUsed,
      latencyMs: governance.latencyMs,
      inputTokens: governance.inputTokens,
      outputTokens: governance.outputTokens,
      toolCalls: toolCalls.map(({ name, input, ok, durationMs }) => ({ name, input, ok, durationMs })),
      redactions,
    });
    governance.auditId = audit.auditId;
  } catch (err) {
    // DECISION: show the result even if the audit write fails, but surface the failure loudly in the panel.
    // A production build would likely fail closed here; for a demo, visibility beats a blank screen.
    governance.auditError = err instanceof Error ? err.message : String(err);
  }

  return { result: output, governance };
}
