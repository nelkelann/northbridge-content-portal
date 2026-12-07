# Northbridge Content Portal — Compliance pre-check (prototype)

**Northbridge Capital's writers get an AI compliance pre-check on any draft before it reaches the formal review queue, and nothing restricted ever leaves Northbridge's cloud to get there.** The portal runs on Vercel and owns the experience and the AI orchestration. Workfront request data, the approved-language rules library and the audit trail stay behind Northbridge's own API layer, which authenticates every call and strips restricted fields and terms (client names, embargoed performance figures) *before* the response crosses the boundary. The model works with redacted data only, cites rules by ID, returns structured flags with suggested rewrites, and every run is written to Northbridge's audit log. The Governance panel shows all of this for each run.

## Live URLs

| What | URL |
|---|---|
| Portal (try it here) | **https://northbridge-portal-three.vercel.app** |
| Northbridge API layer (mock customer API) | https://northbridge-api-lime.vercel.app (`/api/health` is public; everything else needs the bearer token) |
| Repo | https://github.com/nelkelann/northbridge-content-portal |

No login is needed for the portal.

## Try it in 60 seconds

1. Open the portal. Each button below loads a draft **and runs it**:
   - **1 · Clean email** → `PASS`, no flags.
   - **2 · Guaranteed returns** → `FAIL`, high severity `NB-PERF-001` on "guaranteed returns" / "risk-free", plus missing disclosures.
   - **3 · Superlative + missing disclosure** → `FAIL`, medium `NB-SUP-001` ("The best sustainable fund in Europe") and high `NB-RISK-001` `(missing)`.
   - **4 · Tricky: restricted client name** → watch the **Governance** panel: the client name and embargoed figure in the draft are replaced with `[REDACTED:CLIENT]` / `[REDACTED:FIGURE]`, and `client_name` / `unreleased_performance` are stripped from the Workfront record. Expand "Exact draft text the model saw" to confirm. The model still flags `NB-CONF-001` because it sees that a client was referenced.
2. Edit any draft or paste your own (≤ 4,000 chars) against one of the request IDs and click **Run compliance pre-check**.

Each run takes about 7–13 s. The Governance panel shows the requested and served model, the provider, total and model latency, input/output tokens, every tool call (with its own latency), each redaction and where it happened, any guardrail corrections, and the `audit_log` row ID.

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    U[Writer]
  end

  subgraph Vercel["Vercel (presentation, orchestration, AI)"]
    P["Portal · Next.js App Router<br/>apps/portal"]
    R["/api/precheck<br/>Vercel Function"]
    AISDK["AI SDK generateText<br/>tools + Output.object (zod)"]
    P --> R --> AISDK
  end

  GW["Vercel AI Gateway<br/>AI_MODEL + fallback order<br/>(OIDC auth)"]
  LLM["Model providers<br/>Anthropic / Google"]

  subgraph Customer["Northbridge cloud — real design: their AWS account<br/>(prototype: separate Vercel project + Neon)"]
    API["Northbridge API layer<br/>apps/northbridge-api<br/>bearer auth · redaction"]
    DB[("Postgres (Neon)<br/>workfront_requests · approved_language_rules<br/>restricted_fields · restricted_terms · audit_log")]
    API --> DB
  end

  U -- HTTPS --> P
  AISDK -- "model calls (redacted data only)" --> GW --> LLM
  R -- "1 POST /api/redact" --> API
  AISDK -- "2 tool: getRequestContext → GET /api/requests/:id" --> API
  AISDK -- "3 tool: getApprovedLanguage → GET /api/rules" --> API
  R -- "4 POST /api/audit" --> API
```

Source: [`docs/architecture.mmd`](docs/architecture.mmd).

**Request flow for one pre-check**

1. Browser → `POST /api/precheck` on the portal (the only endpoint the browser calls).
2. Portal → `POST /api/redact` on the API layer. Restricted terms in the draft are replaced inside the customer boundary, and the term list never leaves it.
3. AI SDK `generateText` runs a tool loop through AI Gateway:
   - `getRequestContext(requestId)` → `GET /api/requests/:id` (restricted columns stripped by the API, per the `restricted_fields` table)
   - `getApprovedLanguage(channel)` → `GET /api/rules?channel=` (channel rules plus all-channel rules)
   - then the structured output step, validated against a zod schema: `{ verdict, summary, flags[{ ruleId, severity, excerpt, issue, suggestedRewrite }] }`
4. Deterministic guardrails in portal code: flags citing unknown rule IDs are dropped, the verdict is recomputed from severities, and the run fails closed if the rules were never loaded. Any correction is shown in the panel.
5. Portal → `POST /api/audit`. The API writes the `audit_log` row (draft SHA-256, redacted draft, flags, model, tokens, latency, tool calls, redactions). Failed model runs are recorded with `verdict = 'error'`.

## What stays outside Vercel, and why

| Stays in Northbridge's cloud | Why |
|---|---|
| Workfront request data | System of record; Northbridge owns entitlements to it. |
| Approved-language rules library | Owned and versioned by Compliance; the portal only reads it per request. |
| Restricted-field and restricted-term registries | The definition of "restricted" is itself sensitive (it *is* a list of client names). Redaction runs where the data lives, so nothing restricted is ever sent out and redacted later. |
| Audit log | Regulatory record; must sit with the firm's records retention, not with a vendor-hosted front end. |
| Database credentials | The portal project has **no** `DATABASE_URL`. Neon is connected only to the API project, so the "never talk to the database directly" rule is enforced by configuration. |

**In the real design** the API layer is a customer-owned service in Northbridge's AWS account (e.g. API Gateway + Lambda or ECS, in front of RDS). In this prototype it is a second Vercel project in the same monorepo (`apps/northbridge-api`) so the HTTP boundary, the bearer token and the redaction are real and testable. The portal depends only on the HTTP contract, so swapping in the AWS-hosted API means changing `NORTHBRIDGE_API_URL` and the auth scheme.

**Production hardening for the boundary** (not built):
- Replace the static shared bearer token with short-lived, audience-scoped credentials: Vercel OIDC tokens federated into AWS IAM, so the AWS API can verify the caller is this Vercel project and environment with no stored secret. UNVERIFIED: exact IAM trust-policy setup not tested here.
- Private connectivity / static egress IPs for the AWS allow-list via Vercel Secure Compute. UNVERIFIED: plan availability and setup not checked for this prototype.
- Rate limiting on `/api/precheck` with Vercel Firewall, since it's a public endpoint that spends tokens (currently bounded only by the 4,000-character cap and the AI Gateway budget).

## What is mocked

- **Workfront**: four seeded rows in `workfront_requests` (`WF-10421` to `WF-10424`). No Workfront API calls.
- **Rules library**: nine illustrative rules in `approved_language_rules`. They look like UK financial-promotion rules but are **not** legal or regulatory advice.
- **Restricted data**: `Halvorsen Pension Trust` (fictional client), embargoed figures `11.2%` / `9.4%`, and two restricted columns. All names and figures are fictional.
- **The customer API layer** itself (see above), and its auth (static bearer token).
- **Formal compliance review**: not built (see Known gaps).

## Vercel products used, and where

| Product | Where | How |
|---|---|---|
| **Vercel Functions** | `apps/portal/app/api/precheck/route.ts`, all of `apps/northbridge-api/app/api/*` | Next.js route handlers; `maxDuration = 60` on the AI route. |
| **AI SDK 7** | `apps/portal/lib/precheck.ts` | `generateText` with `tool()` + `Output.object({ schema })`, `stopWhen: isStepCount(6)`. |
| **AI Gateway** | same file | Model string from `AI_MODEL` (`anthropic/claude-sonnet-5.5`). Fallback order from `AI_FALLBACK_MODELS` via `providerOptions.gateway.models` (`anthropic/claude-haiku-5.5` → `google/gemini-3.5-flash`). All three are flagged zero-data-retention and no-training in the gateway catalogue. The served model and provider come from the response and gateway metadata and are shown in the panel. |
| **Vercel OIDC** | portal project | Authenticates the AI SDK to AI Gateway. No `AI_GATEWAY_API_KEY` is set anywhere. |
| **Vercel Marketplace (Neon Postgres)** | `northbridge-api` project only | Provisioned with `vercel integration add neon`; injects `DATABASE_URL`. |
| **Environment variables (Sensitive)** | both projects | `NORTHBRIDGE_API_TOKEN` stored as Sensitive (not readable back). |
| **Deployment Protection** | both projects | Standard Protection (default): previews need Vercel login, production aliases are public. |
| **Monorepo projects** | `.vercel/repo.json` | Two projects from one repo, each with its own root directory. |

UNVERIFIED: model **fallback** is configured but has not been exercised (the primary model has served every run so far). The option shape follows the current AI Gateway docs.

## Repo layout

```
apps/portal            Next.js App Router + Tailwind: UI, /api/precheck, AI SDK orchestration
apps/northbridge-api   Next.js route handlers: mock customer API layer (auth, redaction, audit)
db/schema.sql          Tables (idempotent)
db/seed.sql            Mock data (idempotent upserts)
docs/architecture.mmd  Mermaid diagram
DECISIONS.md           Running decision log (plus inline `DECISION:` comments in code)
```

## Run locally

Requires Node 20.9+ and pnpm, plus access to the two Vercel projects.

```bash
pnpm install
cd apps/northbridge-api && vercel env pull .env.local     # DATABASE_URL (token is Sensitive: add it yourself)
node --env-file=.env.local scripts/apply-db.mjs           # applies db/schema.sql + db/seed.sql
cd ../portal && vercel env pull .env.local                # VERCEL_OIDC_TOKEN for AI Gateway (valid 12h)
# set NORTHBRIDGE_API_URL=http://localhost:4000 and the same NORTHBRIDGE_API_TOKEN in both .env.local files
pnpm dev:api   # :4000
pnpm dev:portal  # :3000
```

See `apps/*/.env.example` for all variables.

## Known gaps

- **Workflow stretch goal not built** (human accept/reject → simulated formal review via callback). I left it out on purpose to keep the core small and verified. It would fit naturally as a Vercel Workflow started from a "Send to formal review" button, with a hook the reviewer resumes.
- **No Git-triggered deploys yet.** Connecting the Vercel projects to GitHub needs a GitHub login connection on the Vercel account. Deploys currently go through the Vercel CLI from this repo.
- **Static bearer token** between portal and API (see production hardening above).
- **No rate limiting** on the public AI route. Spend is bounded by the draft-size cap and the AI Gateway budget.
- **Term redaction is literal matching** (case-insensitive) against a registry. It won't catch misspellings or paraphrases ("a large Norwegian pension trust"). A production version would add entity detection inside the customer boundary.
- **Audit write failure doesn't block the result** (the panel shows it in red). Production should probably fail closed.
- The model occasionally reports one issue as several flags (e.g. three `NB-PERF-001` excerpts in example 2). That's acceptable for a pre-check, but worth tuning.
