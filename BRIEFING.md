# Presenter briefing: Northbridge compliance pre-check

This is your prep doc. **[DEMO.md](DEMO.md)** is the click-by-click script for the live demo. This doc covers *what to explain*, *in what order*, and *every trade-off* you should be ready to defend. Read it once end to end, then use the session plan in section 2 and the cheat sheet in section 7 on the day.

---

## 1. The story in one paragraph (learn this)

> Northbridge wants AI to pre-check marketing copy before it hits their slow, expensive compliance queue. The data that makes the check useful (client names, mandates, embargoed performance) is exactly the data that can't leave their cloud. So I split ownership along one rule: **Vercel owns the experience, the orchestration and the AI. Northbridge owns the data, the entitlements and the record.** The browser only talks to Vercel. Vercel only talks to Northbridge's API, never their database. Redaction happens inside Northbridge's API, the model only sees redacted text, and every check is written to their audit log with the model, provider, cost and what was withheld. AI Gateway gives them Bedrock-first routing, model choice, failover and cost per check without provider-specific code.

The thing evaluators should remember: **the boundary is enforced by configuration, not by convention.** The portal project has no database credentials at all.

---

## 2. Session plan

### If you have ~45 minutes

| Time | Section | What you're proving |
|---|---|---|
| 0–3 | Problem and design rule (section 3A) | You understood the customer, not just the tech |
| 3–8 | Architecture diagram (section 3B) | Clear ownership split; the one seam |
| 8–16 | Live demo (DEMO.md, beats 1–5) | It works end to end, publicly |
| 16–20 | Customer-side console (section 3C) | The boundary is real from *their* side |
| 20–26 | Code tour, 5 stops (section 3D) | You own the implementation |
| 26–38 | Trade-offs (section 4): pick 5–6, invite the rest | Judgement |
| 38–45 | Production path + Q&A (sections 5, 8) | You know what "real" takes |

### If you have ~20 minutes

Story (1 min) → diagram (2) → demo beats 2, 4, 5 from DEMO.md (8) → console + 401 (2) → three trade-offs: **tool-calling vs prefetch**, **static token vs federation**, **redaction in the API vs the portal** (5) → production path (2).

### Setup (10 minutes before)

- Two tabs: portal + API console. Optional third: Vercel dashboard → AI Gateway → Logs.
- Run scenario 1 once to warm up (cold start).
- Toggles reset: Sonnet, Bedrock on, outage off.
- Have `DECISIONS.md` and `apps/portal/lib/precheck.ts` open in an editor (or on GitHub) for the code tour.

---

## 3. Walkthrough: what to show and what to say

### A. The problem and the design rule (3 min)

Say:
- **Who:** a large asset manager, content supply chain on Workfront, a formal compliance review on every promotion.
- **Pain:** most rejections are predictable (guarantees, superlatives, missing risk warnings, naming clients). Catching them earlier saves review cycles.
- **Constraints, in their words:** data and entitlements stay in their cloud; the regulatory record stays in their cloud; they're AWS-committed; Finance wants cost attribution; Risk wants failover.
- **The rule:** Vercel = presentation, orchestration, AI. Customer = data, entitlements, records. Browser → Vercel only. Vercel → customer API only.

Don't open the app yet. Get agreement on the rule first; everything after is evidence for it.

### B. Architecture (5 min)

Show the Mermaid diagram (README renders it on GitHub). Walk the four numbered arrows:

1. **`POST /api/redact`**: the draft goes to *their* API first. Restricted terms are replaced there, and the term list never leaves.
2. **`getRequestContext` tool** → `GET /api/requests/:id`: the Workfront record comes back with restricted columns already stripped.
3. **`getApprovedLanguage` tool** → `GET /api/rules`: the rules library is read per request, never copied into the portal.
4. **`POST /api/audit`**: their API writes the record into their DB.

Then the right-hand side: AI Gateway → **Bedrock first**, Anthropic or Google as fallback. Auth to the Gateway is Vercel OIDC, so no API key exists.

Explain the prototype honestly: *"In reality the API layer is API Gateway + Lambda in Northbridge's AWS. Here it's a second Vercel project so the boundary is real and you can click it. The portal only depends on the HTTP contract, so swapping it is a URL and an auth change."*

### C. The customer side (4 min)

Open the API console. Point at, in order:
1. **"Portal DB access: None"**. Back it up: the Neon integration is attached only to the `northbridge-api` project.
2. **Boundary activity**: the runs from your demo, with model, Amazon Bedrock, withheld count, cost.
3. **Restricted-data registry**: field names, and *counts* of restricted terms. "Even this page never shows the values."
4. **AI spend by campaign**: "Cost comes from AI Gateway metadata on every call. It's stored in *their* audit log and joined to Workfront campaigns in *their* DB. Finance doesn't need a Vercel login to attribute spend."
5. **Try the boundary without a token** → 401. Do the "forge an audit record" one: it's the most convincing.

### D. Code tour: 5 stops (6 min)

Keep it to these. Each one shows a decision, not just code.

| Stop | File | What to say |
|---|---|---|
| 1. Orchestration | `apps/portal/lib/precheck.ts:65` (`runPrecheck`) | The whole flow in one function: redact → tool loop → guardrails → audit. Each hop is timed and streamed (`hop()`). |
| 2. Gateway config | `apps/portal/lib/precheck.ts:181–195` | Model, fallbacks, Bedrock order and cost tags are **gateway options, not app code**. Swapping providers is a string. |
| 3. Contract + guardrails | `apps/portal/lib/schema.ts:5–25`, `precheck.ts:227–245` | Zod schema is the contract the UI renders. Code drops unknown rule IDs, recomputes the verdict from severities, and **fails closed** if the rules never loaded. |
| 4. Redaction | `apps/northbridge-api/lib/redact.ts:14, 40` | Field-level (registry-driven, key removed entirely) and term-level (longest-first, aggregated by category, value never returned). |
| 5. Auth | `apps/northbridge-api/lib/auth.ts:7` | Constant-time bearer check. Say immediately that it's the demo shortcut and what production uses (section 4B). |

Close the tour with **`DECISIONS.md`** (16 numbered decisions) and the `DECISION:` comments (24 in code). Mention the commit history: small commits, never squashed or force-pushed.

---

## 4. Trade-offs

Format: **what I chose → the alternative → why → what it costs → when I'd change it.** You don't need to present all of these. Pick the starred ones (★) proactively and keep the rest for questions.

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
- Change it: first thing in a pilot (section 5).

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

**C5. `temperature: 0`, still not deterministic**
- Re-runs can differ (e.g. scenario 3's second pass caught "leading"). Treat it as a feature in the demo; for production, track flag stability on a fixed test set (an eval suite).

**C6. Non-streaming model output with NDJSON progress events, instead of token streaming**
- Why: the user needs *pipeline* progress (which hop is running), not a typing effect; the output is one verdict object. NDJSON is trivial to produce, parse and debug with `curl`.
- Cost: no partial flags while the model is thinking; about 5–15 s until the verdict.

**★ C7. Sonnet as default instead of Haiku**
- Data: scenario 2 gave **identical flags** on both. Sonnet about **$0.029**, Haiku about **$0.002** (about 13× cheaper).
- Why Sonnet: safer default for nuanced judgement (confidentiality, implied guarantees) in a regulated setting.
- Change it: run an eval set; if Haiku holds up on recall, make it the default and keep Sonnet for "second opinion" or high-risk channels. The switch is a dropdown, not a refactor. That's the point to make.

### D. AI Gateway and models

**★ D1. Bedrock first, Anthropic as backup**
- Why: Northbridge is an AWS shop. Bedrock-served inference can count against their AWS commitment, and the data-placement story stays on AWS. Verified: every run served by Bedrock.
- Cost: `order` is a preference, so if Bedrock is degraded, requests go to Anthropic direct. If they need **Bedrock-only**, that's `only: ['bedrock']`, which then *disables* provider failover. That's a real tension to name: placement vs resilience.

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
**F2. Workflow stretch skipped**: the core was verified first; a durable human-review step doubles the surface area. It's the natural next step (section 5).
**F3. Related Projects not used** for the API URL: it doesn't support CLI deploys, so `NORTHBRIDGE_API_URL` is an env var.
**F4. TypeScript 5.9, not 7**: Next 16's type-check path is proven on 5.x.
**F5. pnpm install scripts for `ai` left unapproved**: the SDK works without them, so there's less supply-chain surface.

---

## 5. Path to production (what you'd do next, in order)

1. **Real boundary:** deploy the API contract in Northbridge's AWS (API Gateway + Lambda/ECS + RDS). Replace the bearer token with OIDC → IAM federation; add private connectivity or static IPs.
2. **Abuse and spend controls:** SSO on the portal, Firewall rate limits, AI Gateway budgets per environment.
3. **Quality:** build an eval set (approved and rejected historical drafts) to measure recall per rule and model; decide Sonnet vs Haiku on data; add prompt caching for the rules library.
4. **Redaction depth:** entity detection inside the customer boundary, on top of the registry.
5. **Record integrity:** insert-only DB role for `audit_log`, retention policy, fail-closed audit.
6. **Close the loop:** "Send to formal review" as a durable Vercel Workflow that pauses for a reviewer and writes the outcome back. This also builds the labelled data for step 3.
7. **Ops:** Git-integrated deploys, preview environments wired to a staging customer API, tracing (`@vercel/otel`).

---

## 6. Gaps, and how to talk about them

Say gaps before you're asked. It reads as ownership, not weakness. A good line: *"Here's what I'd want to fix before this touches real data."* Then go through:

| Gap | One-line answer |
|---|---|
| Static token | Demo shortcut; OIDC → IAM federation is the plan (B1). |
| No rate limiting | Budget plus allowlist plus draft cap today; Firewall rule next (B2). |
| Literal redaction | Proves the boundary; entity detection in their cloud next (A5). |
| No human-review workflow | Deliberately cut to protect the core; designed as a Workflow (F2). |
| Latency 5–15 s | Almost all model time; prefetch plus caching plus Haiku are the levers (C1, C7). |
| Flag noise | Intentional for per-phrase fixes; group by rule in the UI (C4). |
| Append-only not DB-enforced | Insert-only role in production (E2). |
| Old audit rows show cost n/a | They predate cost tracking. |

---

## 7. Numbers cheat sheet

| Metric | Value (measured on production) |
|---|---|
| Run time end to end | ~5–15 s (first event in ~1 s) |
| Model loop share of time | ~90–98% |
| Northbridge API hops | redact 80–600 ms; tools 35–160 ms; audit 70–300 ms |
| Model calls per run | 3 (2 tool steps + 1 structured output) |
| Input / output tokens per run | ~7k in / 0.2–2k out |
| Cost per run, Sonnet 5.5 | ~$0.018–0.030 |
| Cost per run, Haiku 5.5 | ~$0.0016–0.0023 |
| Gateway tag reporting fee | ~$0.0004 per run |
| 10k checks/month | ~$200–300 Sonnet, ~$20–30 Haiku (before caching) |
| Provider serving Claude | Amazon Bedrock (every run so far) |
| Rules / requests / restricted fields / terms | 9 / 4 / 2 / 5 |
| Commits / DECISIONS entries / DECISION comments | 17 / 16 / 24 |

---

## 8. Hard questions (short answers)

**"Isn't the extra API hop a performance cost?"** Yes, about 5% of the run. The waterfall shows it. The model is the other 95%.

**"Why should Vercel be in this picture at all if the data stays in AWS?"** Because the parts that change fastest are the experience, the AI orchestration and model choice. Vercel made those a dropdown and a config option (Bedrock, fallback, cost) instead of provider-specific code, while the customer kept everything they're accountable for.

**"What stops the model leaking data it shouldn't see?"** It never receives it. Redaction runs before the model, in their API, and the Model's view proves it.

**"What if the model says pass when it shouldn't?"** Guardrails catch inconsistency, not omission. That's why it's a *pre*-check and formal review stays. An eval set measures the miss rate.

**"Could Compliance change the rules without engineering?"** Yes. Rules and restrictions are rows in their DB; the portal reads them per request.

**"How do you know which model made a decision six months from now?"** `audit_log` stores the requested model, the served model, the provider, every routing attempt and the Gateway generation IDs.

**"Why not just use Bedrock directly?"** You could. AI Gateway adds one API across providers, failover across providers *and* models, per-request cost and tags, and OIDC auth, and Bedrock remains the preferred provider underneath. That's the "augment, don't replace" point.

**"What would you do differently with more time?"** Prefetch the always-needed context and cache the rules (C1), build the eval set (5.3), then the human-review Workflow (5.6).
