# Northbridge Content Portal: Compliance pre-check (prototype)

**Northbridge Capital's writers get an AI compliance pre-check on any draft before it reaches the formal review queue, and nothing restricted ever leaves Northbridge's cloud to get there.** The portal runs on Vercel and owns the experience and the AI orchestration. Workfront request data, the approved-language rules library and the audit trail stay behind Northbridge's own API layer, which authenticates every call and strips restricted fields and terms (client names, embargoed performance figures) *before* the response crosses the boundary. The model works with redacted data only, is served through **Amazon Bedrock** first via AI Gateway (and, with their own Bedrock credentials via BYOK, would bill to their AWS account), fails over to another model without app changes, and every run is written to Northbridge's audit log **with its cost**, so Finance can see AI spend per campaign from the customer's own system of record.

> **Presenting this?** Use the slide deck at **https://northbridge-portal-three.vercel.app/story.html** (Tell → Show → Tell), the stage-direction script in **[BRIEFING.md](BRIEFING.md)**, a short, easy-to-read script in **[SCRIPT-SHORT.md](SCRIPT-SHORT.md)** (long-form version: [SCRIPT.md](SCRIPT.md)), bullet talking points in **[TALKING-POINTS.md](TALKING-POINTS.md)**, and the trade-off reference in **[docs/TRADEOFFS.md](docs/TRADEOFFS.md)**. [DEMO.md](DEMO.md) is the scenario one-pager.

## Live URLs

| What | URL |
|---|---|
| **Portal** (start here) | **https://northbridge-portal-three.vercel.app** |
| **Northbridge API console** (customer side) | **https://northbridge-api-lime.vercel.app**: live audit feed, AI spend by campaign, restricted registry, token probe |
| Repo | https://github.com/nelkelann/northbridge-content-portal |

No login is needed. The API's data endpoints (`/api/requests`, `/api/rules`, `/api/redact`, `/api/audit`) require the bearer token. Only `/api/health` and the console page are public.

![Restricted client redacted before the model sees it](docs/screenshots/portal-redaction.png)

## Try it in 60 seconds

1. Open the **portal**. Each scenario card loads a draft **and runs it**. Watch the **Live boundary trace** light up hop by hop (streamed from the server):
   - **01 Clean email** → `PASS`.
   - **02 Guaranteed returns** → `FAIL`, high-severity `NB-PERF-001` flags. Click **Apply N fixes**, then **Re-run**: it passes.
   - **03 Superlative + missing disclosure** → `FAIL`: `NB-SUP-001` on "the best", high `NB-RISK-001` missing.
   - **04 Tricky: restricted client name** → open **Model's view**: the client name and the embargoed `11.2%` are **black bars**. They were replaced by Northbridge's API before leaving their cloud, and `client_name` / `unreleased_performance` were stripped from the Workfront record. The model still flags `NB-CONF-001`.
2. Under the draft, the **Northbridge AI policy** is **Bedrock only**. Pick **Gemini 3.5 Flash** (outside policy) and run: the gateway refuses it and the approved Claude on Bedrock serves the check. Or toggle **Simulate primary model outage**: it falls back to Claude Haiku, still on Bedrock. The Governance panel shows the policy, the refused or failed attempt, the served model, the provider and the cost.
3. Open the **API console**: your runs appear within 5 s with cost and items withheld, and **Try the boundary without a token** returns `401`.

![Fallback after a simulated outage, with cost and waterfall](docs/screenshots/portal-fallback.png)

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    U[Writer]
  end

  subgraph Vercel["Vercel (presentation, orchestration, AI)"]
    P["Portal · Next.js App Router<br/>apps/portal"]
    R["/api/precheck<br/>Vercel Function · NDJSON stream"]
    AISDK["AI SDK generateText<br/>tools + Output.object (zod)"]
    P --> R --> AISDK
  end

  GW["Vercel AI Gateway<br/>OIDC auth · provider policy: Bedrock only<br/>approved fallbacks<br/>cost + workfront tags"]
  LLM["Amazon Bedrock (approved)<br/>nothing served outside policy"]

  subgraph Customer["Northbridge cloud: real design is their AWS account<br/>(prototype: separate Vercel project + Neon)"]
    API["Northbridge API layer<br/>apps/northbridge-api<br/>bearer auth · redaction · console"]
    DB[("Postgres (Neon)<br/>workfront_requests · approved_language_rules<br/>restricted_fields · restricted_terms · audit_log")]
    API --> DB
  end

  U -- HTTPS --> P
  AISDK -- "model calls (redacted data only)" --> GW --> LLM
  R -- "1 POST /api/redact" --> API
  AISDK -- "2 tool: getRequestContext → GET /api/requests/:id" --> API
  AISDK -- "3 tool: getApprovedLanguage → GET /api/rules" --> API
  R -- "4 POST /api/audit (incl. cost, provider, attempts)" --> API
```

Source: [`docs/architecture.mmd`](docs/architecture.mmd).

**One pre-check, step by step**

1. Browser → `POST /api/precheck` on the portal (the only endpoint the browser calls). The response is an NDJSON stream of progress events, so the UI shows each boundary hop as it happens.
2. Portal → `POST /api/redact`. Restricted terms in the draft are replaced inside the customer boundary, and the term list never leaves it.
3. AI SDK `generateText` runs a tool loop through AI Gateway:
   - `getRequestContext(requestId)` → `GET /api/requests/:id` (restricted columns stripped per `restricted_fields`)
   - `getApprovedLanguage(channel)` → `GET /api/rules?channel=` (channel rules plus all-channel rules)
   - then the structured-output step validated by zod: `{ verdict, summary, flags[{ ruleId, severity, excerpt, issue, suggestedRewrite }] }`
   - gateway options: `only: ['bedrock']` (or `order: ['bedrock','anthropic']` under "Bedrock preferred"), `models: [fallbacks…]`, `tags: ['app:compliance-precheck','workfront:<id>']`
4. Code guardrails: drop flags citing unknown rule IDs, recompute the verdict from severities, fail closed if the rules were never loaded. Corrections are shown in the UI.
5. Portal → `POST /api/audit`: the API writes the regulatory record (draft SHA-256, redacted draft, flags, model, provider, model attempts, tokens, **cost**, generation IDs, tool calls, redactions). Failed model runs are recorded as `verdict = 'error'`.

## What stays outside Vercel, and why

| Stays in Northbridge's cloud | Why |
|---|---|
| Workfront request data | System of record; Northbridge owns entitlements to it. |
| Approved-language rules library | Owned and versioned by Compliance; the portal only reads it per request. |
| Restricted-field and restricted-term registries | The definition of "restricted" is itself sensitive (it *is* a list of client names). Redaction runs where the data lives, so nothing restricted is sent out and then redacted. The API console shows only field names and term *counts*. |
| Audit log, including AI cost | Regulatory record with the firm's retention. Cost lives next to the record, so Finance joins spend to Workfront campaigns without exporting either. |
| Database credentials | The portal project has **no** `DATABASE_URL`. Neon is connected only to the API project. |
| Model inference (policy) | By default Claude runs **only on Amazon Bedrock**, enforced by AI Gateway (`only`); "Bedrock preferred" (`order`) is the opt-in alternative that allows failover to Anthropic direct. The prototype uses Vercel's Bedrock keys; in production Northbridge adds its own Bedrock credentials via AI Gateway BYOK (zero token markup), so usage bills to their AWS account and can count against their commitment. Turning off "Fallback to Vercel Keys" keeps every request on their credentials ($0.20 per 1,000 requests). |

**In the real design** the API layer is a customer-owned service in Northbridge's AWS account (e.g. API Gateway + Lambda or ECS in front of RDS). Here it's a second Vercel project in the same monorepo (`apps/northbridge-api`) so the HTTP boundary, the bearer token and the redaction are real and testable. The portal depends only on the HTTP contract.

**Production hardening for the boundary** (not built):
- Replace the static shared bearer token with short-lived, audience-scoped credentials: Vercel OIDC tokens federated into AWS IAM. UNVERIFIED: the exact IAM trust-policy setup wasn't tested here.
- Private connectivity / static egress IPs for the AWS allow-list via Vercel Secure Compute. UNVERIFIED: plan availability and setup weren't checked.
- Rate limiting on `/api/precheck` with Vercel Firewall (currently bounded by the 4,000-character cap, the model allowlist and the AI Gateway budget).
- Put the API console behind Northbridge SSO (it's public here only so reviewers can see the customer side).

## What is mocked

- **Workfront**: four seeded rows (`WF-10421` to `WF-10424`). No Workfront API calls.
- **Rules library**: nine illustrative rules modelled loosely on UK financial-promotion rules. **Not** legal or regulatory advice.
- **Restricted data**: `Halvorsen Pension Trust` (fictional client), embargoed figures `11.2%` / `9.4%`, two restricted columns. Everything is fictional.
- **The customer API layer** and its auth (static bearer token).
- **Outage**: simulated by requesting a model ID that can't resolve (`…-simulated-outage`), which triggers AI Gateway's model fallback. That's a model-level failure. A real provider outage would also be covered by provider failover within the same model.
- **Formal compliance review**: not built (see Known gaps).

## Vercel products used, and where

| Product | Where | How |
|---|---|---|
| **Vercel Functions** (streaming) | `apps/portal/app/api/precheck/route.ts`, `apps/northbridge-api/app/api/*` | Route handlers; the pre-check streams NDJSON progress events; `maxDuration = 60`. |
| **AI SDK 7** | `apps/portal/lib/precheck.ts` | `generateText` + `tool()` + `Output.object({ schema })`, `stopWhen: isStepCount(6)`. |
| **AI Gateway: provider policy and routing** | same | Model from an allowlist (`AI_MODEL` default `anthropic/claude-sonnet-5.5`); policy **Bedrock only** = `providerOptions.gateway.only = ['bedrock']` with fallbacks limited to models Bedrock serves; **Bedrock preferred** = `order = ['bedrock','anthropic']`. **Verified**: under Bedrock only, Gemini is refused by the gateway and Claude Sonnet on Bedrock serves the check; a simulated outage falls back to Haiku on Bedrock; with no approved fallback the gateway returns 400. Production would pin the same rule team-wide with the AI Gateway provider allowlist. |
| **AI Gateway: spend** | same | Per-step `providerMetadata.gateway` cost summed per run; `tags` (`workfront:<id>`) for Gateway reporting; served model and provider read from gateway routing metadata (not `response.modelId`, which echoes the requested ID after a fallback). |
| **Vercel OIDC** | portal project | Authenticates the AI SDK to AI Gateway; no `AI_GATEWAY_API_KEY` anywhere. |
| **Vercel Marketplace (Neon Postgres)** | `northbridge-api` project only | `vercel integration add neon`; injects `DATABASE_URL`. |
| **Sensitive environment variables** | both projects | `NORTHBRIDGE_API_TOKEN` (not readable back). |
| **Deployment Protection** | both projects | Standard Protection: previews need Vercel login, production aliases are public. |
| **Monorepo projects** | `.vercel/repo.json` | Two projects from one repo, each with its own root directory. |

All three allowlisted models are flagged `zdr: all` / `no_training: all` in the AI Gateway catalogue (checked 2026-12-07).

## Repo layout

```
apps/portal            Next.js App Router + Tailwind: UI, /api/precheck (streaming), AI SDK orchestration
apps/northbridge-api   Next.js: mock customer API (auth, redaction, audit) + customer-side console page
db/schema.sql          Tables (idempotent, incl. v2 cost columns)
db/seed.sql            Mock data (idempotent upserts)
docs/                  Mermaid diagram, screenshots
DEMO.md                How to present it
DECISIONS.md           Running decision log (plus inline `DECISION:` comments in code)
```

## Run locally

Requires Node 20.9+ and pnpm, plus access to the two Vercel projects.

```bash
pnpm install
cd apps/northbridge-api && vercel env pull .env.local     # DATABASE_URL (the token is Sensitive: add it yourself)
node --env-file=.env.local scripts/apply-db.mjs           # applies db/schema.sql + db/seed.sql
cd ../portal && vercel env pull .env.local                # VERCEL_OIDC_TOKEN for AI Gateway (valid 12h)
# set NORTHBRIDGE_API_URL=http://localhost:4000 and the same NORTHBRIDGE_API_TOKEN in both .env.local files
pnpm dev:api     # :4000
pnpm dev:portal  # :3000
```

## Known gaps

- **Workflow stretch goal not built** (human accept/reject → simulated formal review via callback). Natural next step: a "Send to formal review" button that starts a durable Vercel Workflow, pauses on a reviewer hook, and writes the outcome to `audit_log`.
- **No Git-triggered deploys yet**: connecting the projects to GitHub needs a GitHub login connection on the Vercel account. Deploys currently go through the Vercel CLI.
- **Static bearer token** between portal and API (see hardening above).
- **Public AI route with no rate limit.** Spend is bounded by the draft cap, the model allowlist and the AI Gateway budget.
- **Literal term redaction**: case-insensitive matching against a registry. It won't catch paraphrases ("a large Norwegian pension trust").
- **Model splits issues into several flags** (e.g. four `NB-PERF-001` phrases in scenario 2). That's intentional for one-click per-phrase fixes, but noisy.
- **Latency 5–15 s per run**, almost all in the model loop (see the waterfall). Prompt caching of the rules library and a smaller model are the obvious levers.
- Audit rows recorded before cost tracking was added show cost `n/a`.
- Audit write failure doesn't block the result (shown in red). Production should probably fail closed.
