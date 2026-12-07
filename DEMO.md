# Demo playbook: Northbridge compliance pre-check

> This is the scenario one-pager (problem, Vercel's role, what stays, outcomes). **For the word-for-word presenter script use [BRIEFING.md](BRIEFING.md)**, and the slide deck at [/story.html](https://northbridge-portal-three.vercel.app/story.html).

## Scenario

**Content supply chain portal on Vercel → governed AI compliance pre-check that never takes restricted data out of the customer's cloud**

### Current state and problem

Northbridge Capital (asset manager) produces marketing content through a Workfront-driven supply chain. Every draft queues for a formal compliance review that is slow and expensive. Most rejections are for predictable reasons: performance guarantees, unsubstantiated superlatives, missing risk warnings, naming clients without consent.

They want AI to catch these *before* formal review, but three things block them:

- **Data can't leave.** Client names, mandate details and embargoed performance figures are restricted (some are potential MNPI). A front end that sends drafts straight to a model is a non-starter.
- **Regulatory record.** Every AI-assisted check has to be auditable in *their* systems, not a vendor's.
- **AI policy and spend in their books.** Only approved AI providers may run (today that's Bedrock), and they must prove which one ran every check. Finance wants AI spend in their own books, by campaign, like any other cost.

### Vercel's role: own presentation, orchestration and the AI experience

- **Next.js on Vercel** for the portal UI, with **Vercel Functions** running the AI orchestration (streaming progress to the browser).
- **AI SDK** for the tool-calling loop and schema-validated structured output (zod). The model calls Northbridge's API through two tools and returns typed flags, not prose.
- **AI Gateway** to **enforce the provider policy** (`only: ['bedrock']`, so a model outside policy is refused by the gateway itself), approved fallbacks, per-request cost and **cost tags** (`workfront:<request>`), with **OIDC** auth so no API key is stored anywhere.
- **Vercel Marketplace (Neon)** standing in for the customer database. It is connected *only* to the customer-API project.

### What stays with Northbridge

- **Data and entitlements:** Workfront request data, the approved-language rules library, and the restricted-data registry (field-level and term-level). Redaction runs *inside* their API, so restricted values never leave, not even to the portal.
- **Regulatory record:** the `audit_log` lives in their database, written by their API, including model, provider, tokens, cost, tool calls and what was withheld.
- **Cloud commitments:** by default Claude runs **only on Amazon Bedrock** (a hard gateway filter). "Bedrock preferred" is the one-setting alternative if they'd rather have failover to Anthropic direct. With their own Bedrock credentials in AI Gateway BYOK, inference bills to their AWS account and can draw down their commitment. The prototype uses Vercel's Bedrock keys.
- In the real design their API layer is API Gateway + Lambda in front of RDS in their AWS account. In this prototype it's a second Vercel project so the boundary is real and clickable.

### Outcomes to validate

| Outcome | Where you prove it in the demo |
|---|---|
| Restricted data never reaches the model | Scenario 4 → "Model's view" black bars + Governance "Withheld at the boundary" |
| The portal can't touch the database | API console → "Portal DB access: None" + token probe returns 401 |
| Every AI check is a regulatory record | Governance "Audit receipt #N" → same row appears live in the API console |
| AI runs only on approved providers, provably | Policy **Bedrock only** → pick Gemini → the gateway refuses it and the approved Claude on Bedrock serves the check; the audit row shows requested vs served |
| Staying in policy when a model fails | "Simulate primary model outage" → next approved model, still on Bedrock |
| AI spend in their own books | Governance "Cost of this check" + API console "AI spend by campaign" |
| Writers get faster, not just policed | Apply-fix and re-run: fail → pass in two clicks |

---

## Before you present (5 minutes)

1. Open two browser tabs side by side (or two windows on one screen):
   - **Portal**: https://northbridge-portal-three.vercel.app
   - **API console**: https://northbridge-api-lime.vercel.app
2. **Warm it up:** click scenario 1 once and let it finish. The first run after a quiet period pays a cold start.
3. Check the controls: policy **Bedrock only**, model **Claude Sonnet 5.5**, **Simulate primary model outage** off.
4. Optional third tab: Vercel dashboard → AI Gateway → Logs, to show the same requests and tags from Vercel's side.
5. Confirm AI Gateway credit or budget is fine (each Sonnet run costs about $0.02–0.03).

Runs take about 5–15 s. That's long enough to narrate the live trace, so use it rather than filling the silence.

---

## Run of show (~7 minutes)

### 0:00 — Frame it (30 s)

> "Northbridge wants AI to pre-check marketing copy before it hits their compliance queue. The catch: the data that makes this useful, like client names and embargoed performance, is exactly the data that can't leave their cloud. So the design rule is: Vercel owns the experience and the AI, Northbridge owns the data, the entitlements and the record. The browser only talks to Vercel, and Vercel only talks to their API, never their database."

Point at the two pills in the portal header: **Hosted on Vercel** and **Northbridge API console**.

### 0:30 — The happy path (45 s)

Click **01 Clean email**.

- While it runs, point at the **Live boundary trace**: blue lane is Vercel, orange is Northbridge. "Redact draft" crosses first, then the model loop calls two tools, `getRequestContext` and `getApprovedLanguage`, each an authenticated call into their API. Then the audit write.
- Result: **Pass**, zero flags.

> "The model isn't guessing the rules. It fetched this channel's rules from Northbridge's library through a tool, and returned a typed result. Code then checks the contract: every rule ID must exist and the verdict must match the severities."

### 1:15 — It catches real problems, and helps fix them (1 min 15 s)

Click **02 Guaranteed returns**.

- Result: **Fail**, several high flags. Click a flag: the draft flips to **Model's view** and the excerpt pulses.
- Click **Apply N fixes** (or apply a couple individually to show it), then **Re-run pre-check**. Verified on production: fail (6 flags) → apply all → **pass**.

> "This is the writer's experience: not a red light, a rewrite. Fixes are drop-in replacements, and required disclosures get inserted verbatim from the rules library."

### 2:30 — The boundary moment (1 min 30 s): **the key beat**

Click **04 Tricky: restricted client name**.

- In the trace, the first hop already says **2 restricted categories replaced**, with `client_name withheld` and `unreleased_figure withheld`. Then `getRequestContext` shows its *own* withheld fields: `client_name` and `unreleased_performance` were stripped from the Workfront record.
- Open **Model's view**: the client name and the 11.2% figure are **black bars**. "This is literally what the model received."
- The model still flags **NB-CONF-001**: it knows a client was named without knowing who.
- Note that "Apply fix" is disabled on those flags: the model never saw the original wording, so a human has to edit it.

> "Redaction doesn't happen in the portal and it isn't a prompt instruction. It happens in Northbridge's API, driven by a registry in their database. The list of restricted names never leaves their cloud. Compliance can add a term without a Vercel deploy."

### 4:00 — Their side of the line (1 min)

Switch to the **API console** tab.

- **Boundary activity**: the runs you just did are at the top (refreshes every 5 s), with verdict, model, **Amazon Bedrock**, items withheld, cost and time.
- **Restricted-data registry**: field names and *counts* of restricted terms. "Even this page doesn't show the values."
- **Try the boundary without a token** → click `GET /api/requests/WF-10424` → **401 Unauthorized: boundary held**. Then `POST /api/audit (forge a record)` → 401.
- KPI tile: **Portal DB access: None**.

### 5:00 — Your AI policy, enforced and on the record (1 min 30 s)

Back to the portal. Load **02 Guaranteed returns** and scroll to Governance.

1. **The policy:** point at **Northbridge AI policy · enforced by AI Gateway**, set to **Bedrock only**. Governance shows "Provider policy: Bedrock only · `only: [bedrock]` · hard filter" and "Model served: Claude Sonnet 5.5 via **Amazon Bedrock**." "Your policy is configuration the gateway enforces, not a promise in our code."
2. **Ask for something outside policy:** pick **Gemini 3.5 Flash** (its tile reads "Outside policy · gateway will refuse"), hit **Run**. Routing shows **~~Gemini 3.5 Flash~~ not on Bedrock · refused → Claude Sonnet 5.5 @ bedrock**; Model served says "requested Gemini 3.5 Flash (refused: outside policy)". "The refusal happened in the gateway, not in our UI. Gemini is served by Google Vertex, so your policy ruled it out, and the record shows exactly what ran instead."
3. **A model fails, the policy holds:** switch back to Sonnet, toggle **Simulate primary model outage**, run again. Routing shows **~~claude-sonnet-5.5~~ → Claude Haiku 5.5 @ bedrock**. "Fallbacks are limited to models Bedrock serves, so even a failure can't take you out of policy."
4. **Your books:** the **Cost of this check** tile, then in the API console the new audit rows (requested vs served model, provider, cost) and **AI spend by campaign**. "Finance reports AI spend from your own system of record, joined to Workfront data that never left your cloud."
5. *(Optional)* flip the policy to **Bedrock preferred**: "If you'd rather have resilience than placement, it's one setting: the gateway may fail over to Anthropic direct. Your call, not ours."

### 6:30 — Close (30 s)

> "Vercel took the parts that change fast: the experience, the AI orchestration and the enforcement of your AI policy. Northbridge kept the parts they're accountable for: the data, the entitlements, and the record. The seam between them is one authenticated HTTP contract, so swapping this mock for their real AWS API is a URL and an auth change."

Show the **Where the time went** waterfall if asked about latency: nearly all the time is the model loop. Northbridge's API hops are tens of milliseconds.

---

## If something goes wrong live

| Symptom | What to do |
|---|---|
| A run errors with an AI Gateway message (credit or budget) | Switch to **Haiku** (cheapest). Otherwise use scenario 4's trace from earlier and the API console, which work without AI. Screenshots are in `docs/screenshots/`. |
| First run is slow | Cold start: say so, it's a good moment to explain Fluid compute. Pre-warm next time. |
| A verdict differs from the card's "Expect" | LLM variance. Open Governance → Guardrails to show code enforcing the contract, and point out the audit row is still written. |
| Re-running scenario 3 after fixes still fails on "companies **leading** the transition" | That's correct: NB-SUP-001 lists "leading". Use it: "the second pass looks at the whole draft again." Scenario 2 is the reliable fail→pass demo. |
| Console doesn't show the new run | It refreshes every 5 s; reload once. |

---

## Likely questions

**"Why not let Vercel query the database? It'd be faster."**
The API hops are 40–150 ms against roughly 10 s for the model, so it isn't the bottleneck. More importantly, the entitlement and redaction logic must live with the data owner. The portal project literally has no `DATABASE_URL`.

**"How would auth work in production? A shared bearer token isn't enough."**
Agreed, it's the demo shortcut. Production would use short-lived, audience-scoped credentials: Vercel OIDC tokens federated into AWS IAM, so their API Gateway verifies the caller is *this* project and environment with no stored secret, plus private connectivity or static egress IPs (Vercel Secure Compute) for the allow-list. *(Recommended direction; not built or tested here.)*

**"Does our data train the model? Where does inference happen?"**
The model allowlist only includes models flagged zero-data-retention and no-training in the AI Gateway catalogue, and the model only ever receives redacted text. The default "Bedrock only" policy keeps Claude inference on AWS, enforced by the gateway. In production the same rule is pinned team-wide with the AI Gateway provider allowlist, and regional inference can pin the region. *(Allowlist and region pinning are not configured in this prototype.)*

**"What if the model hallucinates a rule or says pass when it shouldn't?"**
Code guardrails: flags citing unknown rule IDs are dropped, the verdict is recomputed from severities, and the run **fails closed** if the rules weren't loaded. Any correction is shown in the panel and stored. It's a *pre*-check: the formal human review still happens.

**"What does this cost at scale?"**
Shown per run: about $0.02–0.03 on Sonnet and about $0.002 on Haiku for a typical draft. 10,000 checks a month is roughly $200–300 on Sonnet or $20–30 on Haiku, before any prompt caching. AI Gateway budgets cap spend.

**"How long to make this real?"**
The portal and orchestration are production-shaped. The real work is on Northbridge's side: exposing Workfront and the rules library behind their API Gateway, and the auth federation. The contract is four endpoints.

**"What would you add next?"**
1. **Human-in-the-loop handoff:** "Send to formal review" as a durable **Vercel Workflow** that pauses for a reviewer's approve or reject and writes the outcome back to the audit log.
2. **Vercel Firewall** rate limiting on the public AI route.
3. Entity detection inside the customer boundary, so redaction catches paraphrases, not just registry terms.
4. Prompt caching of the rules library to cut cost and latency.
