# Trade-off reference: Northbridge compliance pre-check

The full reasoning behind every deliberate choice, for Q&A depth. The presenter script is **[../BRIEFING.md](../BRIEFING.md)**; the slide deck shows the six headline trade-offs.

Each entry: **what I chose → the alternative → why → what it costs → when I'd change it.** ★ = worth raising proactively.


### A. Architecture and the boundary

**★ A1. A separate customer API instead of letting Vercel read the database**
- Alternative: portal queries Postgres directly (simpler, one fewer hop).
- Why: it's the design rule, and entitlements and redaction must run where the data lives. Enforced by config: the portal has no `DATABASE_URL`.
- Cost: an extra network hop per call (measured **35–160 ms per tool call, 80–600 ms for redaction**) and a second service to run.
- Put it in proportion: the model loop is **5–15 s**, so the boundary adds about 5% latency. The waterfall in the Governance panel shows this live.
- Change it: never for regulated data. For truly public reference data, maybe.

**A2. The mock API runs on Vercel, not AWS**
- Alternative: deploy a real Lambda + API Gateway in AWS.
- Why: the brief asked for it, the HTTP contract is what matters, and it keeps one toolchain. The boundary is still real: separate project, separate secrets, token-gated.
- Cost: doesn't exercise cross-cloud networking, IAM or egress controls. Those are exactly the production unknowns.
- Change it: first thing in a pilot (see BRIEFING.md, Tell 2 · path to production).

**A3. Next.js route handlers for the API instead of Hono or Express**
- Why: same framework as the portal, zero config on Vercel, one lockfile.
- Cost: a heavier framework than a 5-endpoint API needs. Irrelevant once it's re-implemented in AWS.

**★ A4. Redaction inside the customer API, not in the portal or the prompt**
- Alternatives: (a) portal-side redaction; (b) tell the model "don't repeat client names".
- Why: (a) would mean shipping the restricted-names list *to Vercel*, which is itself a leak; (b) the model would still *see* the data. Only (c), redaction at the source, means restricted values never leave.
- Cost: an extra round trip for the draft (`/api/redact`), and the portal can't redact offline.
- Bonus: restrictions are **data** (`restricted_fields`, `restricted_terms` tables), so Compliance can add a term without a Vercel deploy.

**★ A5. Literal term matching instead of entity detection**
- Why: deterministic, explainable, auditable, fast; good enough to prove the boundary.
- Cost: misses paraphrases ("a large Norwegian pension trust") and misspellings. **This is the biggest functional gap. Say it before they do.**
- Change it: add NER or a classifier *inside* the customer boundary (e.g. a model in their AWS account), keeping the registry as the allow/deny source of truth.

**A6. Redacted fields are removed entirely (not nulled), and reported by category**
- Why: nothing downstream can tell "restricted" from "absent"; the Governance panel can still prove something was withheld without revealing what.
- Cost: the model can't reason about a field it doesn't know exists (by design).

### B. Security

**★ B1. A static shared bearer token between portal and API**
- Alternative: Vercel OIDC tokens federated into AWS IAM (short-lived, audience-scoped, no stored secret), plus private connectivity or static egress IPs (Vercel Secure Compute).
- Why: simplest thing that proves an authenticated boundary in a prototype. Constant-time compare, stored as a Sensitive env var.
- Cost: a long-lived shared secret; rotation is manual (I rotated it once during setup).
- Change it: before any real data. **This is the #1 production change.** (The exact IAM trust-policy setup isn't tested here, so call it the recommended direction.)

**★ B2. Public portal with no login**
- Why: the brief required it ("try it in under a minute").
- Cost: anyone can spend AI credit. Mitigations in place: 4,000-character cap, a **fixed model allowlist** (clients can't send arbitrary model IDs), and the AI Gateway budget. **Missing: rate limiting.**
- Change it: Vercel Firewall rate limit on `/api/precheck` now; SSO for a real deployment.

**B3. The API console is public**
- Why: so a reviewer can see the customer side without credentials.
- Cost: run metadata (not draft text, not restricted values) is visible to anyone.
- Change it: behind Northbridge SSO in any real deployment. It's flagged with a `DECISION:` comment in the code.

**B4. Preview deployments protected, production public**
- Vercel's Standard Protection, left as default. Previews need a Vercel login; production aliases are public, as the brief needs.

### C. AI design

**★ C1. Model-driven tool calling instead of deterministic prefetch** (the most interesting one)
- Alternative: the portal fetches the request context and rules *before* calling the model, in one prompt.
- Why tool calling: the brief asked for it, and it's the extensible pattern. Adding a tool later (e.g. "check fund factsheet", "look up prior approvals") needs no orchestration change, and the tools are the *only* path to customer data, so they're a natural audit point.
- Cost, honestly: each tool step is a separate model round trip that re-sends the conversation. A run is **3 model calls and about 7k input tokens**. Prefetch would be one call, probably about half the cost and latency, and fully deterministic about what's fetched.
- What I'd say: "For this exact flow, prefetch is cheaper. I'd keep tools where the model genuinely chooses what to look up, and prefetch the always-needed context. Prompt caching of the rules library is the next lever either way."

**C2. Structured output (zod) instead of free text**
- Why: the UI, the guardrails and the audit log all depend on a typed shape; "Apply fix" needs a machine-usable excerpt and rewrite.
- Cost: an extra step in AI SDK 7 (structured output counts as a step), and less nuance than prose.

**★ C3. Code guardrails after the model**
- Why: the model proposes, code enforces. Unknown rule IDs are dropped; the verdict is **recomputed from severities**; the run **fails closed** if the rules never loaded. Every correction is shown and stored.
- Cost: can hide a model mistake that a human might want to see. Mitigated by listing every correction.
- What it doesn't catch: a *missed* violation (false negative). That's why this is a *pre*-check and human formal review still happens.

**C4. Short excerpts → more, smaller flags**
- Why: drop-in rewrites make "Apply fix" safe and precise. Verified: scenario 2 goes fail → apply all → **pass**.
- Cost: noisier lists (e.g. four NB-PERF-001 flags for one draft).
- Change it: group flags by rule in the UI while keeping per-phrase fixes.

**C5. `temperature: 0` is requested, but Bedrock ignores it**
- The AI SDK logs that `temperature` isn't supported for Claude 5.5 on Bedrock, so the setting has no effect there. That's one reason re-runs can differ (e.g. scenario 3's second pass caught "leading"). Treat it as a feature in the demo; for production, track flag stability on a fixed test set (an eval suite).

**C6. Non-streaming model output with NDJSON progress events, instead of token streaming**
- Why: the user needs *pipeline* progress (which hop is running), not a typing effect; the output is one verdict object. NDJSON is trivial to produce, parse and debug with `curl`.
- Cost: no partial flags while the model is thinking; about 5–15 s until the verdict.

**★ C7. Sonnet as default instead of Haiku**
- Data: scenario 2 gave **identical flags** on both. Sonnet about **$0.029**, Haiku about **$0.002** (about 13× cheaper).
- Why Sonnet: safer default for nuanced judgement (confidentiality, implied guarantees) in a regulated setting.
- Change it: run an eval set; if Haiku holds up on recall, make it the default and keep Sonnet for "second opinion" or high-risk channels. The switch is a dropdown, not a refactor. That's the point to make.

### D. AI Gateway and models

**★ D1. Bedrock only by default (a policy the gateway enforces), "Bedrock preferred" as the opt-in**
- Why: Northbridge only approves Bedrock, and has to prove what ran. `only: ['bedrock']` is a hard filter applied by AI Gateway, so a model outside policy is **refused by the gateway, not by our UI**. Fallbacks are limited to models Bedrock serves (Sonnet → Haiku). **Verified:** asking for Gemini (served by Google Vertex) under Bedrock only was refused and the approved Claude Sonnet on Bedrock served the check; with no approved fallback the gateway returns a 400; a simulated outage fell back to Haiku on Bedrock.
- Cost: no cross-provider failover. If Bedrock is fully down, the pre-check fails closed, an `error` audit row is written, and drafts go to formal review as today: convenience lost, not compliance. "Bedrock preferred" (`order: ['bedrock','anthropic']`) trades placement for resilience, and it's one setting.
- Billing caveat: the prototype uses Vercel's Bedrock keys (`credentialType: system` in Gateway metadata). For usage to bill to Northbridge's AWS account, add their Bedrock credentials via AI Gateway BYOK (zero token markup) and turn off "Fallback to Vercel Keys" ($0.20 per 1,000 requests). If they enforce ZDR, mark that BYOK key ZDR-compliant or requests fail.
- Production: pin the rule team-wide with the AI Gateway provider allowlist ($0.10 per 1,000 requests, Pro/Enterprise) so application code can't bypass it; the prototype applies it per request.

**D2. Fallback demo uses an unresolvable model ID**
- Why: a safe, repeatable way to trigger model fallback live.
- Cost: it's a *model-level* failure, not a real provider outage (which Gateway also handles via provider failover within the same model). Say so when you demo it.

**D3. Fixed allowlist of ZDR / no-training models instead of the free tier**
- The free-tier models are flagged zero-data-retention: none and no-training: none in the Gateway catalogue. For a governance story that's disqualifying, so you bought credit instead.

**D4. OIDC to AI Gateway instead of an API key**
- No secret to store or rotate. Cost: local dev needs `vercel env pull` (the token lasts 12 h).

**D5. Cost tags per call, campaign joined in the customer DB**
- Tags (`workfront:<id>`) make spend queryable in Gateway reporting; the reporting fee is visible (about $0.0004 per run).
- Campaign isn't known until the first tool call, so it's joined in Northbridge's DB via `audit_log.request_id` rather than tagged. Bonus: Finance gets attribution from *their* system of record.

**D6. Served model read from Gateway routing metadata**
- After a fallback, `response.modelId` still reports the *requested* model. Reading `modelAttempts` gives the truth. A small detail, but it would make the audit record wrong otherwise. Good to mention as an example of verifying rather than assuming.

### E. Data and audit

**★ E1. Audit stores a SHA-256 of the original draft plus the redacted text**
- Why: proves *what* was checked without copying restricted content into a second store; the redacted text is what the model actually saw.
- Cost: you can't reconstruct the original draft from the audit log alone (by design; the original lives with the writer or Workfront).

**E2. "Append-only" is enforced by the API, not the database**
- The API exposes no update or delete. **The DB itself doesn't enforce it** (no restricted grants, no immutability trigger). Production: separate DB role with insert-only grants, or WORM storage.

**E3. Audit failure doesn't hide the result (demo choice)**
- The panel shows a red audit error instead. Production should probably **fail closed**: no audit row, no result. Failed *model* runs are already recorded as `verdict = 'error'`.

**E4. Neon HTTP driver for API routes, WebSocket pool for migrations**
- One-shot HTTP queries suit short serverless invocations (no pool to exhaust). The migration script needs multi-statement SQL, so it uses the pool. In AWS this would be RDS Proxy or similar.

### F. Delivery and process

**F1. CLI deploys instead of Git-triggered deploys**: the Vercel account has no GitHub connection yet. The repo is still the source of truth.
**F2. Workflow stretch skipped**: the core was verified first; a durable human-review step doubles the surface area. It's the natural next step (see BRIEFING.md, Tell 2 · path to production).
**F3. Related Projects not used** for the API URL: it doesn't support CLI deploys, so `NORTHBRIDGE_API_URL` is an env var.
**F4. TypeScript 5.9, not 7**: Next 16's type-check path is proven on 5.x.
**F5. pnpm install scripts for `ai` left unapproved**: the SDK works without them, so there's less supply-chain surface.

---


---

## Hard questions (short answers)

**"Isn't the extra API hop a performance cost?"** Yes, about 5% of the run. The waterfall shows it. The model is the other 95%.

**"Why should Vercel be in this picture at all if the data stays in AWS?"** Because the controls Compliance and Risk need (approved providers only, typed and checked output, cost on the record, a writer UI in the portal they already run) become configuration on Vercel instead of a project, while the customer keeps everything they're accountable for.

**"What stops the model leaking data it shouldn't see?"** It never receives it. Redaction runs before the model, in their API, and the Model's view proves it.

**"What if the model says pass when it shouldn't?"** Guardrails catch inconsistency, not omission. That's why it's a *pre*-check and formal review stays. An eval set measures the miss rate.

**"Could Compliance change the rules without engineering?"** Yes. Rules and restrictions are rows in their DB; the portal reads them per request.

**"How do you know which model made a decision six months from now?"** `audit_log` stores the requested model, the served model, the provider, every routing attempt and the Gateway generation IDs.

**"Why not just use Bedrock directly?"** You could. What AI Gateway adds is the policy layer around it: an enforced provider rule (Bedrock only, refusals recorded), approved fallbacks, cost and tags on every call, routing metadata that proves what ran, and OIDC auth with no stored AI key. Bedrock still does the inference.

**"Only Bedrock is approved. What's the fallback?"** Another Claude model on Bedrock (Sonnet → Haiku, verified). If Bedrock itself is down, the pre-check fails closed, writes an `error` audit row, and drafts go to formal review as they do today. Losing the pre-check costs convenience, not compliance.

**"What would you do differently with more time?"** Prefetch the always-needed context and cache the rules (C1), build the eval set (eval set), then the human-review Workflow (human-review Workflow).
