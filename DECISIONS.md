# Decisions log

Running log of deliberate choices, newest at the bottom. Code-level decisions are
also marked inline with `DECISION:` comments.

## 1. Monorepo with pnpm workspaces, two Next.js apps
- `apps/portal` (Vercel-owned: presentation, orchestration, AI) and
  `apps/northbridge-api` (stand-in for the customer's AWS-hosted API layer).
- The API layer is Next.js route handlers rather than Hono so both apps share
  one toolchain and deploy with zero config. In the real design it would be
  API Gateway + Lambda (or similar) inside Northbridge's AWS account; only the
  HTTP contract matters to the portal.
- pnpm workspaces so Vercel can skip builds for unaffected projects.

## 2. TypeScript 5.9, not 7.x
- `typescript@latest` is 7.x at time of writing; Next.js 16 type-checking is
  proven on 5.x. Not worth the risk for a demo. Revisit later.

## 3. Install scripts for `ai` left unapproved
- pnpm 12 held back install scripts for `ai` (and its `skills` dependency).
  The SDK runs without them, so they stay off (smaller supply-chain surface).

## 4. Restrictions live in data, enforced in the API layer
- `restricted_fields` (column-level: client_name, unreleased_performance) and
  `restricted_terms` (value-level: client names, embargoed figures) are tables
  in the customer database, read by the API layer on every response.
- Value-level terms matter because a writer can type a client name straight
  into a draft. The portal therefore sends every draft through the API
  layer's `/api/redact` before the model sees it. The restricted-terms list
  itself never leaves the customer boundary.
- The audit log stores a SHA-256 of the original draft plus the redacted text
  the model actually saw, so the record proves what was checked without
  copying restricted content into a second place.

## 5. API layer surface kept to five endpoints
- `GET /api/requests/:id` (redacted), `GET /api/rules?channel=`,
  `POST /api/redact`, `POST|GET /api/audit`, `GET /api/health`.
- Bearer token on everything except health. Static shared secret for the demo;
  the production recommendation is in the README (short-lived federated
  credentials / private connectivity).
- Audit is append-only over HTTP; no update or delete route exists.
- Redaction reports *that* a field or term category was withheld, never the
  value, so the Governance panel can prove redaction without leaking.

## 6. AI route: generateText + tools + Output.object, not a chat UI
- One `generateText` call with two tools (`getRequestContext`,
  `getApprovedLanguage`) and `Output.object({ schema })`. AI SDK 7 counts
  structured-output generation as a step, so `stopWhen: isStepCount(6)`
  (2 tool steps + 1 output step + headroom).
- Non-streaming on purpose: the output is a verdict object rendered as a
  whole. Streaming partial flags adds UI complexity for little demo value.
- `temperature: 0` for repeatable verdicts on the canned examples.
- Model in `AI_MODEL` (default `anthropic/claude-sonnet-5.5`), fallbacks in
  `AI_FALLBACK_MODELS` passed as `providerOptions.gateway.models`. Model IDs
  checked against the live gateway catalogue (`/v1/models`) on 2026-12-07.

## 7. Deterministic guardrails after the model
- The model proposes, code enforces: flags citing rule IDs that the tool never
  returned are dropped; the verdict is recomputed from severities; if the
  rules were never loaded the run fails closed. Every correction is listed in
  the Governance panel so nothing is silently changed.

## 8. Audit write failure does not hide the result (demo choice)
- If the audit POST fails the user still sees the result, with a red audit
  error in the Governance panel. Production should likely fail closed.

## 9. Two Vercel projects, CLI deploys (Git integration pending)
- `northbridge-portal` (root `apps/portal`) and `northbridge-api` (root
  `apps/northbridge-api`) created via the Vercel API with explicit root
  directories, linked locally with `.vercel/repo.json`.
- Connecting the GitHub repo for push-to-deploy needs a GitHub login
  connection on the Vercel account (owner action). Until then, deploys run
  from the CLI. The repo is still the source of truth.
- Neon is connected only to `northbridge-api`. The portal project has no
  database credentials at all, which is the boundary rule enforced by config,
  not just by convention.
- Shared bearer token generated with `openssl rand -hex 32`, stored as a
  Sensitive env var on both projects (not readable back from the dashboard).
- Vercel's default Standard Protection stays on: preview deployments require
  Vercel login, while the production aliases are public, which is what the
  brief needs.

## 10. DB setup via a Node script, not psql
- Neon requires SNI-capable libpq and (pooled) channel binding; older local
  psql builds fail on both. `apps/northbridge-api/scripts/apply-db.mjs` uses
  Neon's WebSocket `Pool` (multi-statement capable) so setup needs only Node.
  Verified idempotent by running it twice.
- The Neon Marketplace integration also injected extra env vars into
  `northbridge-api` (AWS_*, NEON_AUTH_*, NEON_AI_GATEWAY_*, etc.). They are
  unused by this code and left as provisioned. Worth pruning in a real project.
- Bearer token rotated once during setup so a local, gitignored copy exists
  for direct curl verification of the API layer.

## 11. Model access: paid credit over free tier
- The AI Gateway free tier only covers a few niche models, which the gateway
  catalogue flags as `zdr: none` / `no_training: none`. For a governance demo
  at an asset manager that undercuts the story, so (owner's call) AI Gateway
  credit was bought and the Claude/Gemini chain kept. All three are flagged
  `zdr: all` / `no_training: all`. ~$0.03/run on Sonnet 5.5.

## 12. Workflow stretch goal skipped
- Core verified end to end on the public URL (all four examples, audit rows
  written, zero restricted terms in stored redacted drafts). The human
  accept/reject Workflow would double the surface area for a demo already
  showing the boundary story. Listed in README as the natural next step.

## 13. UI rebuild: make the boundary visible, not just correct
- Feedback: the first UI was a bare form and the API app looked pointless.
  The architecture was right but invisible. The rebuild makes each claim
  something a reviewer can *see*: a live two-lane trace (Vercel vs Northbridge)
  streamed from the server, the exact redacted text the model saw (black bars),
  flags you can click to locate and one-click apply, and a cost/latency panel.
- NDJSON progress stream from the route instead of AI SDK UI message streams:
  the UI needs boundary-hop events, not tokens.
- Waterfall colours: Vercel `#3987e5`, Northbridge `#d95926`, validated with the
  dataviz palette validator on the `#0f172a` panel (CVD ΔE 26.8). Identity is
  also carried by legend and labels, never colour alone.

## 14. The API app gets a job: customer-side console
- The brief requires a separate API project; visiting it showed one sentence.
  Its homepage is now "what Northbridge sees": live audit feed, AI spend by
  campaign (audit_log ⨝ workfront_requests), the restricted registry (field
  names and term *counts*, never values), and a button that calls the API
  without a token to show the 401.
- It reads the DB directly because it *is* the customer side. Public only for
  the demo; production would put it behind Northbridge SSO.

## 15. Gateway features that carry the story (inspired by the Bedrock scenario brief)
- **Bedrock first**: `order: ['bedrock','anthropic']`. Northbridge is an AWS
  shop; inference can count against their AWS commitment. Verified: every run
  served by Bedrock.
- **Model switch + simulated outage**: client picks from a fixed allowlist (no
  arbitrary model strings on a public route). The outage requests an
  unresolvable model ID, which is what `gateway.models` fails over on.
  Verified on production: Sonnet (unreachable) → Haiku @ Bedrock.
- **Served model from routing metadata**: after a fallback `response.modelId`
  still echoes the requested ID, so the panel and audit read
  `providerMetadata.gateway.routing.modelAttempts` instead.
- **Cost per run** = sum of per-step `gatewayCost` (inference + tag-reporting
  fee). Stored in `audit_log.cost_usd` so Finance joins cost to campaign inside
  the customer DB. Gateway calls are also tagged `workfront:<id>` (reporting
  fee ~$0.000075/tag/request, visible in the panel).
- Campaign isn't known until the first tool call, so it isn't a gateway tag;
  the DB join covers it without an extra pre-fetch.

## 16. Prompt: shorter excerpts, drop-in rewrites
- Excerpts must be the shortest identifying phrase and rewrites must be
  drop-in replacements, so "Apply fix" can patch the draft safely. Side effect:
  more, smaller flags. Accepted; noted in README gaps. Verified that scenario 2
  goes fail → apply all fixes → pass on production.

## 17. Tell → Show → Tell presentation kit
- `apps/portal/public/story.html`: a self-contained HTML deck (no external
  assets, keyboard nav, deep links `#n`, print-to-PDF works) served from the
  portal so the story and the demo are one click apart. Every number on it was
  measured on production (audit_log stats, per-run gateway cost).
- `BRIEFING.md` became a prescriptive SAY / SHOW / CLICK script; the detailed
  trade-off analysis moved to `docs/TRADEOFFS.md` for Q&A depth.
- Tested Gemini 3.5 Flash on production before claiming "three models" on a
  slide: served via Google Vertex, same verdict, but $0.049 (2× Sonnet).
  Kept as a talking point: per-token price doesn't predict per-task cost.

## 18. Correction: Bedrock routing ≠ AWS commitment by itself
- Entry 15 said Bedrock-first routing lets inference "count against their AWS
  commitment". Gateway metadata shows `credentialType: "system"`: the runs used
  **Vercel's** Bedrock keys. That claim only holds with BYOK: Northbridge adds
  its Bedrock credentials (`accessKeyId`/`secretAccessKey`/`region`, supported
  per the BYOK docs) and AI Gateway bills tokens to their AWS account with no
  markup. Turning off "Fallback to Vercel Keys" keeps every request on their
  credentials ($0.20 per 1,000 requests).
- Fixed in README, DEMO, TRADEOFFS, code comment, deck and script. BYOK isn't
  configured in the prototype (it needs the customer's AWS credentials).

## 19. Reframed as a sales pitch to Northbridge
- Deck and script now speak *to* Northbridge (you / your) with a sales arc:
  what we heard → cost of standing still → approach → why Vercel (vs building
  on Lambda + Bedrock, fairly stated) → proof (live demo mapped to each
  stakeholder) → economics → 4-week shadow-mode pilot → mutual plan → ask.
- Economics slide is a live calculator: only AI cost per check is measured;
  every other input is labelled as an example for the customer to replace.
  No Northbridge figures are invented, and no Vercel platform prices are quoted.

## 20. Trade-offs woven into the read-aloud script
- SCRIPT.md now carries optional **[Design rationale]** paragraphs on slides
  4, 5, 7, 8, 10, 12 and 13: what we chose, what we rejected, why, the cost, and
  the production change, in customer-facing language.
- Added an explicit "what does leave your AWS" answer: restricted values never
  leave; the redacted draft does transit Vercel and the model provider
  (mitigated by ZDR/no-training models, BYOK Bedrock, regional inference).
- Estimates are labelled as estimates (e.g. prefetch "roughly half"); untested
  behaviour is labelled (OIDC→IAM, Bedrock-only + fallback).

## 21. Function duration and rendering mode, written down
- `maxDuration = 60` on `apps/portal/app/api/precheck/route.ts`. A check is
  typically 5–15 s: up to 6 model steps (`isStepCount(6)`) plus four calls
  into the customer API, each capped at 8 s. 60 s covers a slow run and a
  model fallback without letting a stuck run hold a function open
  indefinitely. The worst case is bounded by the step cap and the per-call
  timeouts, not by this limit; it is the outer backstop. Revisit if
  prefetching context (TRADEOFFS C1) shortens runs, or if larger drafts are
  allowed.
- `dynamic = "force-dynamic"` on `apps/northbridge-api/app/page.tsx`. The
  console is a live view of the audit feed, spend by campaign and the
  restricted registry, read from the database per request. Without it, Next.js
  could prerender the page at build time and show a stale snapshot, which
  would undercut the "this is the customer's live record" point. Cost: every
  visit hits the database. Fine for a demo console behind SSO in production;
  a busy dashboard would want a short revalidate window instead.

## 22. "Bedrock only" becomes the default, and the demo is about policy, not failover
- The AI Gateway section of the demo and deck had drifted toward a generic
  "switch models / survive an outage / see the cost" story. Northbridge's actual
  requirement is governance: only approved providers, and proof of what ran.
- New control in the portal: **Northbridge AI policy**. `bedrock-only`
  (default) sends `only: ['bedrock']`, a hard filter applied by AI Gateway, and
  limits fallbacks to models Bedrock serves. `bedrock-preferred` sends
  `order: ['bedrock','anthropic']` and keeps cross-provider failover.
- Verified locally against the live gateway and API (audit rows #41–43):
  Gemini under Bedrock only → refused by the gateway, Claude Sonnet on Bedrock
  served; Sonnet outage under Bedrock only → Haiku on Bedrock; Gemini under
  Bedrock preferred → served by Google Vertex. With no approved fallback the
  gateway returns `400 No available providers match the 'only' filter`.
- The Governance panel shows the policy and marks refused models ("not on
  Bedrock · refused"). `policyBlocked` is derived from routing attempts that
  failed with no provider attempt, excluding the simulated outage.
- Not stored as its own audit column: the existing columns (requested model,
  served model, provider, model_attempts) already prove what ran. Production
  would pin the rule team-wide with the AI Gateway provider allowlist.
- Found while testing: Bedrock ignores `temperature` for Claude 5.5 (AI SDK
  warning), so entry 6's `temperature: 0` has no effect there. Left in place
  (it applies on providers that support it); docs corrected.
- Slide 7 now compares against what a compliance team actually weighs (human
  review only, keyword lists in the CMS, a generic AI writing assistant)
  instead of "build it on Lambda + Bedrock".
