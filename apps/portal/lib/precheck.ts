import "server-only";
import { createHash } from "node:crypto";
import { generateText, isStepCount, Output, tool } from "ai";
import { z } from "zod";
import type { Governance, ModelAttempt, PrecheckEvent, Redaction, Span, Stage, ToolTrace } from "./events";
import { MODEL_IDS, onBedrock, OUTAGE_SUFFIX } from "./models";
import { northbridge } from "./northbridge";
import { precheckSchema, type PrecheckOptions, type PrecheckResult } from "./schema";

// DECISION: model and fallbacks come from env vars so ops can swap models
// (or pin a cheaper one) without a code change. Defaults are gateway model strings.
const MODEL = process.env.AI_MODEL ?? "anthropic/claude-sonnet-5.5";
const FALLBACK_MODELS = (process.env.AI_FALLBACK_MODELS ?? "anthropic/claude-haiku-5.5,google/gemini-3.5-flash")
  .split(",")
  .map((m) => m.trim())
  .filter(Boolean);

const SYSTEM = `You are Northbridge Capital's marketing-compliance pre-check assistant.
You review a draft piece of financial promotion before it goes to the formal compliance team.

Process, in order:
1. Call getRequestContext with the Workfront request ID to learn the channel and audience.
2. Call getApprovedLanguage with that channel to load the rules that apply.
3. Check the draft against EVERY returned rule. Only cite rule IDs that the tool returned.

Rules for flags:
- Quote the offending excerpt verbatim from the draft, keeping it as short as possible while still identifying the problem
  (one phrase or sentence, never a whole paragraph). For a missing required disclosure use "(missing)"
  and put the exact required_text in suggestedRewrite.
- suggestedRewrite must be a drop-in replacement for the excerpt: same scope, ready to paste in its place.
- One flag per distinct problem. If several phrases break the same rule in the same way, flag each phrase separately only when each needs its own rewrite.
- Respect each rule's own scope (e.g. a retail-only rule does not apply to institutional audiences).
- Use the severity defined by the rule.
- Placeholders like [REDACTED:CLIENT] or [REDACTED:FIGURE] mean the writer referenced restricted information
  that was removed before you saw it. Treat that as a confidentiality issue if a rule covers it. Never guess the original value.
- Do not invent problems. A compliant draft should get zero flags and verdict "pass".
Verdict: "fail" if any flag is high or medium severity, otherwise "pass".`;

type Emit = (e: PrecheckEvent) => void;

type GatewayMeta = {
  routing?: {
    finalProvider?: string;
    resolvedProvider?: string;
    modelAttempts?: Array<{
      canonicalSlug: string;
      success: boolean;
      providerAttempts?: Array<{ provider: string; success: boolean; statusCode?: number }>;
    }>;
  };
  inferenceCost?: string;
  surchargeCost?: string;
  gatewayCost?: string;
  generationId?: string;
};

function attemptsOf(meta: GatewayMeta | undefined): ModelAttempt[] {
  return (meta?.routing?.modelAttempts ?? []).flatMap((m): ModelAttempt[] =>
    m.providerAttempts?.length
      ? m.providerAttempts.map((p) => ({ model: m.canonicalSlug, provider: p.provider, ok: p.success, statusCode: p.statusCode ?? null }))
      : [{ model: m.canonicalSlug, provider: null, ok: m.success, statusCode: null }],
  );
}

export async function runPrecheck(requestId: string, draft: string, emit: Emit = () => {}, opts: Partial<PrecheckOptions> = {}) {
  const started = performance.now();
  const since = () => Math.round(performance.now() - started);
  const spans: Span[] = [];
  const toolCalls: ToolTrace[] = [];
  const guardrails: string[] = [];
  const redactions: Governance["redactions"] = [];
  let ruleIds = new Set<string>();
  const id = requestId.toUpperCase();

  // Routing plan. Everything below is gateway configuration, not application code.
  const requested = opts.model ?? MODEL;
  const simulatedOutage = opts.simulateOutage ?? false;
  // DECISION: the outage is simulated by asking for a model ID that cannot resolve. That is a
  // model-level failure, which is exactly what `providerOptions.gateway.models` fails over on.
  const primary = simulatedOutage ? `${requested}${OUTAGE_SUFFIX}` : requested;
  const policy = opts.providerPolicy ?? "bedrock-only";
  const bedrockOnly = policy === "bedrock-only";
  // DECISION: under "bedrock-only", fallbacks are limited to models Bedrock serves, so a fallback can never
  // need a provider the policy forbids. Under "bedrock-preferred", any allowlisted model may serve.
  const fallbacks = [...new Set([MODEL, ...FALLBACK_MODELS, ...MODEL_IDS])]
    .filter((m) => m !== requested)
    .filter((m) => !bedrockOnly || onBedrock(m));
  // DECISION: Bedrock is a policy, not a preference, by default: `only` is a hard filter enforced by the gateway.
  // "bedrock-preferred" uses `order` instead and may fail over to Anthropic direct.
  // Billing to Northbridge's own AWS account needs their Bedrock credentials in AI Gateway BYOK. This prototype uses Vercel's keys.
  const routing = bedrockOnly ? { only: ["bedrock"] } : { order: ["bedrock", "anthropic"] };
  const providerOrder = bedrockOnly ? ["bedrock"] : ["bedrock", "anthropic"];
  // DECISION: tag every gateway call with the Workfront request so spend is attributable in
  // AI Gateway reporting; the campaign join happens in Northbridge's DB via audit_log.request_id.
  const tags = ["app:compliance-precheck", `workfront:${id}`];

  // Times one hop, records a span for the waterfall and streams start/done events to the UI.
  async function hop<T>(stage: Stage, fn: () => Promise<T>, describe: (r: T) => { detail: string; redactions?: Redaction[] }) {
    const startMs = since();
    emit({ type: "stage", stage, status: "start" });
    try {
      const r = await fn();
      const durationMs = since() - startMs;
      const d = describe(r);
      spans.push({ stage, startMs, durationMs, ok: true });
      emit({ type: "stage", stage, status: "done", durationMs, ...d });
      return r;
    } catch (err) {
      const durationMs = since() - startMs;
      spans.push({ stage, startMs, durationMs, ok: false });
      emit({ type: "stage", stage, status: "error", durationMs, detail: err instanceof Error ? err.message : String(err) });
      throw err;
    }
  }

  // 1. Boundary redaction of free text. The model only ever receives the redacted draft.
  const draftSha256 = createHash("sha256").update(draft).digest("hex");
  const redacted = await hop("redact", () => northbridge.redact(draft), (r) => ({
    detail: r.redactions.length ? `${r.redactions.length} restricted categor${r.redactions.length === 1 ? "y" : "ies"} replaced` : "nothing restricted",
    redactions: r.redactions,
  }));
  redactions.push(...redacted.redactions.map((r) => ({ ...r, stage: "draft text" })));

  // DECISION: tool executes are thin wrappers over the customer API. The tools
  // are the ONLY way the model gets customer data, so every call is traced here
  // for the Governance panel and the audit log.
  async function traced<T>(
    name: "getRequestContext" | "getApprovedLanguage",
    input: Record<string, unknown>,
    fn: () => Promise<T>,
    describe: (r: T) => { summary: string; redactions: Redaction[] },
  ) {
    const t0 = performance.now();
    try {
      const result = await hop(name, fn, (r) => {
        const d = describe(r);
        return { detail: d.summary, redactions: d.redactions };
      });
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
      execute: async ({ requestId }) => {
        const r = await traced("getRequestContext", { requestId }, () => northbridge.getRequest(requestId), (r) => ({
          summary: `${r.request.id} · ${r.request.channel} · ${r.request.audience}`,
          redactions: r.redactions,
        }));
        // Already redacted by the API layer, so safe to show in the browser.
        if ("request" in r) emit({ type: "context", request: r.request });
        return r;
      },
    }),
    getApprovedLanguage: tool({
      description: "Fetch the approved-language rules that apply to a channel (includes rules for all channels).",
      inputSchema: z.object({ channel: z.enum(["email", "social", "web"]) }),
      execute: ({ channel }) =>
        traced("getApprovedLanguage", { channel }, () => northbridge.getRules(channel), (r) => {
          ruleIds = new Set(r.rules.map((rule) => rule.id));
          return { summary: `${r.rules.length} rules loaded for ${channel}`, redactions: r.redactions };
        }),
    }),
  };

  const auditBase = () => ({
    requestId: id,
    draftSha256,
    redactedDraft: redacted.text,
    modelRequested: requested,
    toolCalls: toolCalls.map(({ name, input, ok, durationMs }) => ({ name, input, ok, durationMs })),
    redactions,
  });

  const modelStart = since();
  emit({ type: "stage", stage: "model", status: "start" });
  let result;
  try {
    result = await generateText({
      model: primary,
      system: SYSTEM,
      prompt: `Workfront request ID: ${id}\n\nDraft to review:\n"""\n${redacted.text}\n"""`,
      tools,
      output: Output.object({ schema: precheckSchema }),
      // Two tool steps + one structured-output step, with headroom for a retry.
      stopWhen: isStepCount(6),
      temperature: 0,
      // DECISION: model fallback, provider order and cost tags are gateway options, not app code.
      providerOptions: {
        gateway: { models: fallbacks, tags, ...routing },
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    spans.push({ stage: "model", startMs: modelStart, durationMs: since() - modelStart, ok: false });
    emit({ type: "stage", stage: "model", status: "error", durationMs: since() - modelStart, detail: message });
    // DECISION: failed runs are part of the regulatory record too. Best-effort 'error' audit row, then surface the original error.
    await northbridge.writeAudit({ ...auditBase(), verdict: "error", latencyMs: since() }).catch(() => {});
    throw err;
  }
  const modelLatencyMs = since() - modelStart;

  // Per-step gateway metadata: who served each call, what it cost.
  const metas = result.steps.map((st) => st.providerMetadata?.gateway as GatewayMeta | undefined);
  const attempts = attemptsOf(metas[0]);
  const signature = (m: GatewayMeta | undefined) => JSON.stringify(attemptsOf(m).map((a) => [a.model, a.provider, a.ok]));
  const routeChanged = metas.some((m) => signature(m) !== signature(metas[0]));
  const lastMeta = metas.at(-1);
  const served = lastMeta?.routing?.modelAttempts?.findLast((m) => m.success)?.canonicalSlug ?? null;
  const sum = (k: "inferenceCost" | "surchargeCost" | "gatewayCost") => metas.reduce((t, m) => t + Number(m?.[k] ?? 0), 0);
  const cost = metas.some((m) => m?.gatewayCost != null)
    ? { inferenceUsd: sum("inferenceCost"), reportingUsd: sum("surchargeCost"), totalUsd: sum("gatewayCost") }
    : null;
  spans.push({ stage: "model", startMs: modelStart, durationMs: modelLatencyMs, ok: true });
  emit({
    type: "stage",
    stage: "model",
    status: "done",
    durationMs: modelLatencyMs,
    detail: `${served ?? requested} via ${lastMeta?.routing?.finalProvider ?? "gateway"} · ${result.steps.length} steps`,
  });

  // 2. Deterministic guardrails over the model output. The model proposes; code enforces the contract.
  const output: PrecheckResult = { ...result.output, flags: [...result.output.flags] };
  if (ruleIds.size === 0) {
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
  const order = { high: 0, medium: 1, low: 2 } as const;
  output.flags.sort((a, b) => order[a.severity] - order[b.severity]);

  const governance: Governance = {
    modelRequested: requested,
    fallbackModels: fallbacks,
    // DECISION: read the served model from gateway routing, not response.modelId, which echoes the requested ID even after a fallback.
    modelUsed: served,
    provider: lastMeta?.routing?.finalProvider ?? lastMeta?.routing?.resolvedProvider ?? null,
    providerOrder,
    providerPolicy: policy,
    // Models the gateway skipped because no permitted provider serves them (distinct from a simulated outage).
    policyBlocked: bedrockOnly
      ? [...new Set(attempts.filter((a) => !a.ok && !a.provider && !a.model.endsWith(OUTAGE_SUFFIX)).map((a) => a.model))]
      : [],
    simulatedOutage,
    attempts,
    routeChanged,
    cost,
    generationIds: metas.map((m) => m?.generationId).filter((g): g is string => !!g),
    tags,
    latencyMs: 0,
    modelLatencyMs,
    inputTokens: result.totalUsage.inputTokens ?? null,
    outputTokens: result.totalUsage.outputTokens ?? null,
    totalTokens: result.totalUsage.totalTokens ?? null,
    steps: result.steps.length,
    spans,
    toolCalls,
    redactions,
    redactedDraft: redacted.text,
    draftSha256,
    guardrails,
    auditId: null,
    auditError: null,
  };

  // 3. Regulatory record, written by the customer's API into the customer's database.
  try {
    const audit = await hop(
      "audit",
      () =>
        northbridge.writeAudit({
          ...auditBase(),
          verdict: output.verdict,
          flags: output.flags,
          modelUsed: governance.modelUsed,
          latencyMs: since(),
          inputTokens: governance.inputTokens,
          outputTokens: governance.outputTokens,
          costUsd: cost?.totalUsd ?? null,
          provider: governance.provider,
          modelAttempts: attempts,
          generationIds: governance.generationIds,
        }),
      (a) => ({ detail: `audit_log #${a.auditId}` }),
    );
    governance.auditId = audit.auditId;
  } catch (err) {
    // DECISION: show the result even if the audit write fails, but surface the failure loudly in the panel.
    // A production build would likely fail closed here; for a demo, visibility beats a blank screen.
    governance.auditError = err instanceof Error ? err.message : String(err);
  }
  governance.latencyMs = since();
  spans.sort((a, b) => a.startMs - b.startMs);

  return { result: output, governance };
}
