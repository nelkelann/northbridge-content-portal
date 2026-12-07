# Talking points: story.html, slide by slide

Bullet-point companion to the deck at **https://northbridge-portal-three.vercel.app/story.html**. Glance and speak in your own words.

- Full paragraphs to read aloud: [SCRIPT.md](SCRIPT.md)
- Clicks, timings and objection handling: [BRIEFING.md](BRIEFING.md)
- Deep trade-off reference: [docs/TRADEOFFS.md](docs/TRADEOFFS.md)

**Each slide has:**
- 🎯 **Land this:** the one sentence they must remember
- 💬 **Cover:** the points to talk through
- 📊 **Proof:** numbers or evidence to cite
- ⚖️ **Trade-off:** the design decision to name, and its cost
- ❓ **Expect:** the question likely to come up

**Anchor line for the whole meeting:**
> Vercel runs the AI experience. You keep custody of your data, entitlements and record, and that's how it's wired, not a promise.

---

## PART 1 · WHY

### 1 · Title

🎯 Catch compliance issues before review, without a single restricted value leaving your AWS.

💬
- The second half of that sentence is the design principle, not a caveat.
- Agenda: why → see it live → economics and pilot.
- Say the ask up front: a 4-week pilot.
- Fictional data in the prototype; platform pricing is in the commercial proposal.

---

### 2 · What we heard from you

🎯 Four teams, four non-negotiables, and only one of them is about AI.

💬
- **Marketing:** writers wait days; most send-backs are the same few mistakes.
- **Compliance:** client names and embargoed figures never go to a model; every check is on *their* record.
- **Technology and Risk:** data and identity stay in AWS; Bedrock preferred; no single-model dependency.
- **Finance:** cost per piece of content, by campaign.
- The hard part is custody and accountability, not choosing a model. The model should be the least-privileged participant.

❓ *Ask them:* "Did we get that right? Roughly how many drafts a month? What's on the restricted list?" Note their numbers for slide 12.

---

### 3 · The cost of standing still

🎯 Your reviewers spend expert time on predictable mistakes.

💬
- The loop: draft → queue → bounced for something predictable → rewrite → wait again.
- Typical bounces: "guaranteed returns", "risk-free", "the best fund", a missing risk warning, a missing past-performance line, a client named without consent.
- Four costs: **speed** (days per loop), **expert time** (reviewers on the obvious), **consistency** (the same rule applied differently), **stalled AI plans** (and the risk of unsanctioned tools).
- No numbers on this slide on purpose. Their numbers come after the demo.

❓ *Ask:* "Which of these hurts most today?"

---

### 4 · Our approach

🎯 Vercel runs what changes fast; Northbridge keeps what it's accountable for.

💬
- **Vercel:** the portal, the orchestration, the AI, routing and model choice.
- **Northbridge:** data, entitlements, the restricted registry, the regulatory record.
- Three rules: browser → Vercel only; Vercel → your API only; **never** your database.
- **Enforced, not promised:** the Vercel project holds no database credentials and has no database driver in its code.

📊 Portal secrets are just the API URL, the API token and the model settings. The database credentials live only on the API project.

⚖️ **API in the middle versus direct database access:** costs an extra hop and a second service. Measured at about 2–6% of a check (tool hops 35–160 ms, redaction up to about 600 ms). Worth it because entitlements must run with the data.

⚖️ **How strong "enforced" is:** in the prototype both projects sit in one Vercel team, so it's a configuration guarantee. In production the data lives in *their* AWS, in a private subnet, and Vercel never holds the keys, so it's enforced by ownership and network design.

⚖️ **Why the stand-in API runs on Vercel:** so the boundary is real and clickable today. The cost is that it doesn't yet test cross-cloud networking or IAM, which is week 1 of the pilot.

❓ "Couldn't someone just add the credentials?" → In the prototype, an admin could. In production, Vercel never has them.

---

### 5 · How it works

🎯 One check, four calls into your API, and the model only ever sees redacted text.

💬
- ① **Redact:** your API cleans the draft against your registry. The list itself never leaves.
- ② **Context (tool):** the Workfront request comes back with restricted fields already stripped.
- ③ **Rules (tool):** your approved-language rules are read live, never copied to Vercel.
- ④ **Record:** your API writes the audit row (model, provider, cost, what was withheld).
- Inference runs through the AI Gateway, Bedrock preferred, with automatic fallback.

📊 3 model steps per check (2 tools plus structured output), capped at 6. About 7k input tokens. 8-second timeout on every call into your API. Progress streams live to the browser.

⚖️ **Redact at the source**, not in the portal (that would ship the client list to Vercel) and not by a prompt instruction (the model would still *see* the data). Cost: an extra round trip, and **exact-term matching misses paraphrases**. That's the biggest gap; the fix is entity detection in their cloud.

⚖️ **Restrictions are data, not code.** Compliance can change them without a release. Fields are removed outright (not blanked), and redaction is reported by category, never by value.

⚖️ **Tool calling versus fetching everything up front:** 3 calls versus 1, so fetching up front would be cheaper here (roughly half, an *estimate*). We chose tools because they're extensible and they're the only path from the model to your data. Production: a hybrid, plus caching the rules.

⚖️ **Structured output:** the UI, the code checks, the audit record and one-click fixes all depend on it. Cost: one extra step and less nuance.

⚖️ **Streaming progress, not text:** writers need progress and a verdict. Cost: flags arrive together at the end (5–15 s).

---

### 6 · What each team gets

🎯 Every capability maps to a need someone in this room raised.

💬
- **Marketing:** rule-cited flags, one-click rewrites, missing disclosures inserted word for word, in the portal they already use. *(Next.js, Functions, AI SDK)*
- **Compliance:** your rules, your registry, your log. Change a rule or restricted term, effective on the next check, with no release.
- **Technology and Risk:** Bedrock preferred, automatic failover, no AI keys stored. *(AI Gateway, OIDC)*
- **Finance:** measured cost on every check, tagged by Workfront request and joined to campaign in your DB.

---

### 7 · Why Vercel

🎯 AWS stays your data plane; Vercel adds the AI and experience layer on top.

💬 Building it yourself on Lambda + Bedrock versus with Vercel:
- **Model choice and failover:** per-provider integrations you maintain → one interface, fallback order as configuration.
- **Bedrock and AWS spend:** Bedrock stays preferred; with **their own Bedrock credentials (BYOK)**, tokens bill to their AWS account at **zero markup**.
- **Cost attribution:** build your own metering → cost returned on every request, plus tags.
- **Agent plumbing:** hand-rolled loops and parsing → a few lines of AI SDK.
- **Writer experience:** a new front end to build → the portal is already on Vercel.
- **Secrets:** keys to store and rotate → identity tokens, no AI key anywhere.

⚠️ **Say this accurately:** the prototype runs Bedrock on **Vercel's** keys. Their AWS commitment is used only once their credentials are plugged in, in the pilot.

📊 Every Claude run was served by Bedrock (16/16, on Vercel's keys). Turning "Fallback to Vercel keys" off costs $0.20 per 1,000 requests.

⚖️ **Bedrock *preferred* versus *only*:** preferred keeps failover. A Bedrock-only filter keeps inference on AWS but disables provider failover; in testing it also blocked a fallback to a non-Bedrock model. Placement versus resilience is **their call**, and either is one line of configuration.

⚖️ **"Fallback to Vercel keys":** on means maximum availability, though some failed-over requests run on our keys. Off means strictly their account, with a fee.

⚖️ **Fixed model list:** a shared service shouldn't accept any model name. All listed models are flagged zero retention and no training; free-tier models were rejected because they were flagged neither.

⚖️ **Cost joined in their DB, not tagged by campaign:** the campaign isn't known until the first tool call. Joining on request ID in their DB gives Finance attribution from their own system of record.

⚖️ **"Model used" read from Gateway routing:** after a fallback, the SDK still reports the *requested* model. Reading the routing record keeps the audit log correct.

❓ "Why not build it ourselves?" → You could; AWS stays your data plane either way. The difference is what you'd build and maintain above it.

---

### 8 · Built with your Risk team in the room

🎯 Here's what's proven, and what we harden together. You hear the gaps from us first.

💬 **Proven today:**
- Redaction inside your API before the model sees anything.
- No database credentials on Vercel; unauthenticated calls get **401**.
- Every check audited, **failed runs included** (recorded as error).
- The model proposes, code decides; fails closed without your rules.
- Automatic model fallback, Bedrock preferred.

💬 **Hardened in the pilot:**
- Shared token → Vercel OIDC tokens federated into **your AWS IAM** (documented by Vercel, **not tested** here).
- Your Bedrock credentials via BYOK.
- Entity-detection redaction **in your cloud**.
- Insert-only audit role; fail closed if the record can't be written.
- SSO, rate limits, spend budgets.

⚖️ **Code checks catch inconsistency, not omissions.** Unknown rule IDs are dropped, the verdict is recomputed and it fails closed, but a *missed* violation isn't caught. That's why it's a *pre*-check, and why the pilot measures the miss rate.

⚖️ **Audit design:** stores a fingerprint of the original draft plus the redacted text the model saw, not the full original (no second copy of restricted data). Gaps: append-only is enforced only by the API, not the DB, and an audit failure doesn't block the result (a demo choice).

⚖️ **Open portal for the demo:** required by the brief. Bounded by a 4,000-character cap, the model list and the Gateway budget. Missing: rate limiting, which comes with SSO and firewall in the pilot. The console is public for the demo only.

⚖️ **Network tiers (Vercel docs):** Static IPs (Pro and Enterprise) → AWS PrivateLink (Advanced Networking) → Secure Compute with VPC peering (Enterprise). The strongest isolation is Enterprise, so raise it in the commercial conversation.

⚖️ **What leaves your AWS:** restricted values, **never**. The **redacted draft does** pass through Vercel to the model provider. Mitigations: zero-retention, no-training models; BYOK Bedrock; regional inference set to their residency policy.

❓ "What does leave?" → Answer it before they ask. Say it plainly.

---

### 9 · What you're about to see

🎯 Each demo step answers one of your non-negotiables.

💬
1. A draft in, rule-cited results out, crossing your API live → **Marketing**
2. "Guaranteed returns": fail → fixes → pass → **Marketing**
3. A confidential client in the draft → **Compliance** *(the key moment)*
4. Your side: audit feed, spend, a blocked call → **Compliance and Finance**
5. Switch models, then take one down → **Technology and Risk**

---

## PART 2 · SEE IT

### 10 · Live demo

🎯 It's real, it's live, and your boundary holds.

**Set-up**
- Two views: the **portal** (writer, on Vercel) and the **console** (theirs, inside the boundary).
- The trace: **blue** is Vercel, **orange** is their cloud, the **dotted line** is the boundary.
- Narrate the trace during every run (5–15 s). No silence.

**Step 1 · Clean email**
- Redact: nothing restricted → model → `getRequestContext` (email, retail) → `getApprovedLanguage` (7 rules: 6 global plus 1 email) → audit.
- **Pass.** The model *fetched* their rules; it didn't guess.

**Step 2 · Guaranteed returns**
- Several high-severity flags, each with a rule ID, the exact words and a drop-in rewrite.
- Click a flag → it jumps to that phrase. Missing disclosures are inserted word for word.
- Apply all → re-run → **pass**. "A rewrite in seconds, not a red light days later."

**Step 3 · Confidential client** ★
- First hop: **2 categories replaced** (client name, unreleased figure).
- Tool hop: **2 fields stripped** from the Workfront record. Different mechanism, same rule.
- **Model's view:** black bars. Exactly what the model received.
- It still flags the confidentiality breach, without knowing who.
- No one-click fix on redacted text, because the model never saw the words. A human edits.
- *Technical:* terms are matched longest first, regardless of capitalisation, and reported by category and count. Fields are removed using the registry. Both happen in their API.

❓ *Ask Compliance:* "Is that the level of control you'd need?"

**Step 4 · Your side (console)**
- Activity feed: verdict, model, **Amazon Bedrock**, items withheld, cost. Refreshes every 5 s.
- Registry: field names and **counts only**, never values.
- Forge an audit record with no token → **401**.

**Step 5 · Choice, failover, cost**
- Sonnet via Bedrock, **~$0.025** per check; the audit number matches the console.
- Switch to Haiku: no code change, **same flags on this draft, ~12× cheaper**.
- Simulate an outage → Sonnet ✗ → **Haiku on Bedrock** ✓, with both attempts recorded.
- Console: **AI spend by campaign**, computed in their DB.
- *Technical:* "model used" comes from Gateway routing; cost is summed across all 3 steps. The outage is model-level; a provider outage is also covered by provider failover.

⚖️ **Demo behaviours that were deliberate:**
- Short excerpts make fixes safe, but produce more flags. Production would group them by rule.
- The model is set to be as consistent as possible but isn't perfectly repeatable (a second pass once caught "leading").
- Fixes are disabled on redacted flags.
- The outage is simulated at the model level.

**Before you leave the demo:** switch **Simulate primary outage** back **off**.

---

## PART 3 · HOW WE GET THERE

### 11 · What you just saw

🎯 Every non-negotiable, demonstrated, not claimed.

💬 Tick them off aloud:
- Restricted data never reached the model → black bars ✓
- Vercel can't touch the database → no credentials, 401 ✓
- Every check on their record → audit # appeared in their console ✓
- No single-model dependency → three models, automatic fallback ✓
- Cost by campaign → computed in their DB ✓
- Writers move faster → fail → pass in two clicks ✓

❓ *Ask:* "Anything on your list we haven't shown?" → make it a pilot success criterion.

---

### 12 · The economics

🎯 Even with conservative inputs, AI cost is a rounding error against the reviewer time you get back.

💬
- Replace the example inputs live with theirs: drafts per month, % sent back, hours per send-back, hourly cost.
- How it works: drafts × % sent back × % caught → send-backs avoided → hours → value. AI cost = drafts × checks per draft × cost per check.
- Example inputs: 400 drafts, 30%, 60%, 3 h, $85 → **72 send-backs avoided, 216 h, ~$18.4k value** against **~$20 AI cost** a month.
- Only the AI cost is **measured**. "% caught" is the key assumption, and the pilot measures it. Don't claim it.
- Excludes platform pricing and implementation effort (commercial proposal).

📊
- Sonnet **~$0.025** per check (range $0.018–0.032).
- Haiku **~$0.002**, about 12× cheaper.
- Gemini Flash **~$0.049** on one run, about 2× Sonnet. Price per token doesn't predict cost per task.
- 10k checks ≈ **$250** on Sonnet, **$21** on Haiku.
- Haiku isn't faster (11.9 s vs 10.1 s average), because it writes longer answers.

⚖️ **Sonnet as the default:** in a regulated setting the costly error is missing a subtle breach, not spending 2¢. One draft isn't evidence, so the pilot's evaluation set picks the default. Switching is a dropdown.

⚖️ **Speed:** about 95–98% of the time is the model. The levers are fewer model calls, fetching context up front, and caching the rules, not the boundary.

---

### 13 · The pilot

🎯 Four weeks, one team, one channel, shadow mode: zero risk to your control.

💬
- **Scope:** one channel (e.g. investor email), one team. The API stood up in **their AWS**. IAM federation, their Bedrock via BYOK, SSO.
- **Shadow mode:** runs alongside formal review, so nothing changes in their control process.
- **Success criteria, agreed up front:**
  - share of send-backs flagged first
  - a false-flag rate writers will tolerate
  - time to approval
  - AI cost per approved piece
  - an audited zero restricted values in model inputs
- **Northbridge brings:** a pilot team, an API owner in AWS, a Compliance rule owner, and 3–6 months of past review outcomes.
- **Vercel brings:** solution engineering, the portal and AI layer, Gateway setup, and weekly readouts.

⚖️ **Shadow mode:** no control risk, but savings are measured *indirectly* (flags versus real send-backs), not realised. That's the right trade for a regulated firm: evidence before reliance.

⚖️ **Small scope:** a decision in 4 weeks, at the cost of not proving every channel. Rollout is the *decision*, not an assumption.

⚖️ **Human-review workflow deferred to phase 2:** valuable, but it would widen the pilot before the core is proven.

---

### 14 · Next steps

🎯 A mutual plan with owners on both sides, ending in a go/no-go.

💬
- **This week:** Northbridge confirms the channel, team and owners. Vercel sends the API contract (4 endpoints) and the security architecture.
- **Week 1:** security review with Risk, agree the criteria and baseline, stand up the API in their AWS, IAM federation and Bedrock BYOK.
- **Weeks 2–3:** shadow mode live; weekly readouts on catches, false flags and cost.
- **Week 4:** results against the criteria → go / no-go across channels.
- It can be short because the hard architecture questions were answered live today.

---

### 15 · The ask

🎯 A 4-week pilot, one channel, shadow mode, against your AWS.

💬
- **You get:** faster approvals, consistent checks, cost by campaign, Bedrock with failover.
- **You keep:** data, entitlements, registry, record, AWS spend.
- **You risk:** nothing in your control process.

❓ **Close:** "What would you need to see to say yes to starting this week?" Then stop talking. Restate their answer, assign an owner, agree a date.

---

## Quick reference

**Numbers**

| | |
|---|---|
| Cost per check | Sonnet ~$0.025 · Haiku ~$0.002 · Gemini Flash ~$0.049 (one run) |
| 10k checks | ~$250 Sonnet · ~$21 Haiku |
| Run time | 5–15 s; the boundary adds ~0.25 s (2–6%) |
| Model calls per check | 3 (2 tools + structured output) |
| Claude via Bedrock | 16/16 (on Vercel's keys; theirs via BYOK in the pilot) |
| BYOK | Zero token markup; fallback to Vercel keys off = $0.20 per 1,000 requests |
| Rules for a channel | 7 (6 global + 1 channel-specific) |

**Say carefully**

| Topic | Say |
|---|---|
| AWS commitment | Only with **their** Bedrock credentials (BYOK). The prototype uses Vercel's keys. |
| "Nothing leaves" | **Restricted values** never leave; the **redacted draft does** pass through Vercel to the model. |
| OIDC → IAM | Documented by Vercel, **not tested** in this prototype. |
| Fetching up front saves "about half" | An **estimate**. |
| Bedrock-only + fallback | Blocks non-Bedrock fallbacks (seen in testing); Bedrock-to-Bedrock fallback is **untested**. |
| % of issues caught | **Not claimed.** The pilot measures it. |

**Gaps to name before they do**
- Exact-term redaction misses paraphrases.
- Shared token in the prototype.
- Code checks catch inconsistency, not omissions.
- Audit log is append-only by API, not by database role.
- No rate limiting on the open demo.
- Strongest network isolation is an Enterprise feature.
