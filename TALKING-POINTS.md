# Talking points: story.html, slide by slide

A middle ground between the full script and bare bullets. For each slide:
- **Say** is a short passage to deliver as written, to open the slide with confidence.
- **Get across** is the points to make in your own words.
- **Trade-off** is the design decision to name, and its cost.
- **→** is your transition line into the next slide.

About **25 minutes** plus Q&A.

Deck: **https://northbridge-portal-three.vercel.app/story.html** · Full script: [SCRIPT.md](SCRIPT.md) · Clicks and objections: [BRIEFING.md](BRIEFING.md)

---

## PART 1 · WHY (≈ 9 min)

### 1 · Title ⏱ 0:45

**Say:**
> "We believe Northbridge can put AI in front of its compliance process, catching the predictable problems before a draft reaches review, without a single restricted value leaving your AWS. That second half isn't a caveat; it's the principle the whole solution is built on. I'll show you why, show it working live, and finish by asking you for one thing: a four-week pilot."

**Get across:**
- Three parts: why → see it live → economics and pilot.
- The prototype uses fictional data; platform pricing is in the commercial proposal.

---

### 2 · What we heard from you ⏱ 2:00

**Say:**
> "Before I show you anything, I want to check we heard you right. Four teams, four non-negotiables, and what struck us is that only one of them is about the AI itself."

**Get across:**
- **Marketing:** days of waiting, and most send-backs are the same few mistakes.
- **Compliance:** client names and embargoed figures never go to a model, and every check is on *your* record.
- **Technology and Risk:** AI only on providers they've approved (today, Bedrock), and proof of which one ran every check.
- **Finance:** AI spend in their own books, by campaign, like any other cost.
- The hard part is custody and accountability. The model should be the least-privileged participant in the system.

**Ask:** "Did we get that right? Roughly how many drafts a month?" *Note the numbers for slide 12.*

---

### 3 · The cost of standing still ⏱ 1:00

**Say:**
> "Today a draft waits in the queue, comes back for something predictable, like 'guaranteed returns' or a missing risk warning, and goes round again. Each loop costs days, and it spends your reviewers' expert time on things software could catch in seconds."

**Get across:**
- Four costs: **speed**, **expert time**, **consistency** (the same rule applied differently), and **stalled AI plans**, with the risk that teams reach for unsanctioned tools.
- No numbers here on purpose. We'll use *theirs* after the demo.

**Ask:** "Which of those hurts most today?"

---

### 4 · Our approach ⏱ 1:30

**Say:**
> "The idea fits on one line. Vercel runs the parts that change fast: the portal, the orchestration and the AI. You keep the parts you're accountable for: your data, your entitlements and your record. And that isn't a policy you have to trust. The Vercel project holds no database credentials at all. It can only reach your data by asking your API, and your API decides what leaves."

**Get across:**
- Browser → Vercel only. Vercel → your API only. **Never** your database.
- The portal's only secrets are the API address, the API token and the model settings. It doesn't even include a database driver.

**Trade-off:** An API in the middle costs an extra hop and a second service to run. We measured it at **2–6% of a check**, because the model is the other 90%+. Worth it, because entitlements must run where the data lives.

**Be precise:** in the prototype both projects sit in one Vercel team, so it's a configuration guarantee. In production the data is in *your* AWS account on a private network, and Vercel never has the keys.

→ "Here's what that looks like for a single check."

---

### 5 · How it works ⏱ 1:45

**Say:**
> "One check makes four calls into your API. First, your API cleans the draft, so your list of restricted names never leaves AWS. Then the model asks, through two tools, for the Workfront request and your approved-language rules, and your API strips restricted fields before answering. Finally, your API writes the record. The model only ever sees redacted text."

**Get across:**
- Model calls go through the **AI Gateway**, which enforces your provider policy: **Bedrock only**. Nothing is served outside it.
- The model returns a **structured result** (verdict, rule ID, exact excerpt, rewrite), not prose. That's what makes one-click fixes and code checks possible.
- *Technical, if useful:* 3 model steps per check, capped at 6. 8-second timeouts on every call into your API. Progress streams live to the browser.

**Trade-off: redaction at the source.** Redacting in the portal would mean sending your client list to Vercel. A prompt instruction would still *show* the model the data. So it runs in your API. The cost: today it's exact-term matching, which **misses paraphrases**. That's the biggest gap, and the fix is entity detection running in your cloud.

**Trade-off: tools versus fetching everything up front.** Fetching up front would be one model call instead of three, so cheaper and faster (roughly half, an estimate). We chose tools because they're extensible and they're the only path from the model to your data. In production we'd combine both and cache the rules.

---

### 6 · What each team gets ⏱ 1:00

**Say:**
> "Every capability here earns its place against something one of you told us."

**Get across** *(look at each owner as you go)*:
- **Marketing:** rule-cited flags and one-click rewrites, in the portal writers already use.
- **Compliance:** your rules and your restricted registry, changeable without a software release, and your log.
- **Technology and Risk:** your AI policy, enforced. Bedrock only; a model outside policy is refused, and the record shows what ran. No AI keys stored.
- **Finance:** AI spend in your books. Each check's cost is written to your audit log and joined to campaign in your database, so you report from your system, not a vendor dashboard.

---

### 7 · Why Vercel ⏱ 1:30

**Say:**
> "You have four real options: human review alone, which is today; keyword lists in your CMS; a generic AI writing assistant; or this pre-check. Only the last one catches nuance in seconds, against *your* live rules, without restricted data reaching a model, only on providers you've approved, with every check on *your* record. And on Vercel, each of those is configuration, not a project."

**Get across:**
- **Keyword lists** only catch exact words, and the copied list drifts from the real rules.
- **A generic AI assistant** catches nuance, but uses its own idea of "compliant", sends the draft as written, runs wherever the vendor decides, and keeps the record in the vendor's logs.
- **What makes it configuration:** AI Gateway for the provider policy, cost and no stored AI keys; the AI SDK for the tool loop and typed output; Functions in the portal writers already use.
- With *your* Bedrock credentials (BYOK), tokens bill to your AWS account at **zero markup**.

**Say this exactly:**
> "In the prototype, Bedrock runs on Vercel's keys. In the pilot we plug in yours, so it's your account and your commitment."

**If the CTO asks "why not build it ourselves on AWS?":** you could, and your data stays in AWS either way. The question is who builds and runs the provider policy and its audit trail, the typed tool loop, cost written to your record, and the writer experience.

**Trade-off: Bedrock *only* versus Bedrock *preferred*.** Only keeps every request on Bedrock; if Bedrock is fully down, the pre-check fails closed and drafts go to formal review as today. Preferred stays up by failing over to Anthropic, but leaves Bedrock to do it. That's your policy choice, and it's one setting.

→ "Now, what your Risk team will want to hear."

---

### 8 · Built with your Risk team in the room ⏱ 1:30

**Say:**
> "I'd rather you hear the gaps from me than find them in your security review. So here's what's proven today, and what we'd harden together in the pilot."

**Get across, proven today:**
- Redaction inside your API, before the model.
- No database credentials on Vercel; unauthenticated calls get **401**.
- Every check audited, **failed runs included**.
- The model proposes, code decides: the verdict is recomputed, and it fails closed if your rules weren't loaded.
- **Bedrock-only enforced by the gateway:** a model outside policy is refused and recorded.

**Get across, hardened in the pilot:**
- Shared token → short-lived identity federated into **your AWS IAM** (documented by Vercel, not yet tested here).
- Your Bedrock credentials, with "Fallback to Vercel Keys" off so every request runs on your account.
- Your provider policy pinned **team-wide** with the AI Gateway allowlist, so no application code can bypass it.
- Smarter redaction **in your cloud**.
- Insert-only audit log; fail closed if it can't be written.
- SSO, rate limits and budgets.

**Trade-off:** the code checks catch *inconsistency*, not *omissions*. If the model misses something, code won't notice. That's why this is a pre-check, not a replacement for review.

**Say this before they ask:**
> "Restricted values never leave your AWS. The redacted draft does pass through Vercel to the model, so we only use zero-retention, no-training models, and with your Bedrock credentials the inference runs on your account."

**If networking comes up:** Static IPs (Pro and Enterprise), AWS PrivateLink, or Secure Compute with VPC peering (Enterprise). The strongest isolation is an Enterprise feature.

---

### 9 · What you're about to see ⏱ 0:30

**Say:**
> "Five things, and each one answers one of your non-negotiables."

**Get across:** read the five bold lines only. Make sure Compliance knows step 3 is theirs.

→ *Switch to the browser.*

---

## PART 2 · SEE IT (≈ 11 min)

### 10 · Live demo

**Open with:**
> "This is a working prototype on public URLs. The portal is your writer's view, on Vercel. The console is your view, from inside your boundary. On the right is the live trace: blue is Vercel, orange is your cloud, and the dotted line is your boundary. Every time something crosses it, you'll see it."

*Narrate the trace during every run (5–15 s). Never wait in silence.*

#### Step 1 · Clean email ⏱ 1:30

**Say while it runs:**
> "First, your API checks the draft for restricted content. It's clean. Now the model asks your API for the Workfront request, then for your seven email rules, and your API writes the record."

**Land it:** **Pass.** The model didn't guess your rules; it read them from your library.

#### Step 2 · Guaranteed returns ⏱ 2:00

**Say:**
> "Every flag cites your rule, quotes the exact words, and offers a compliant rewrite. Watch: I'll apply the fixes and re-run."

**Get across:**
- Click a flag, and the draft jumps to that phrase.
- Missing disclosures are inserted word for word from your library.
- **Fail → pass in two clicks.** "A rewrite in seconds, not a red light three days later."

#### Step 3 · Confidential client ⏱ 2:30 ★ *slow down*

**Say:**
> "This newsletter names a confidential client and quotes an embargoed return. Before anything left your cloud, your API replaced both. When the model asked for the Workfront record, your API stripped two more fields. And this" *(open Model's view)* "is exactly what the model received. Those black bars are your client and your figure. It never saw them, and it still caught the breach."

**Get across:**
- There are two mechanisms: text-level and field-level redaction. Same rule, both driven by data in your database.
- No one-click fix on redacted text, because the model never saw the words. A human edits.

**Ask Compliance:** "Is that the level of control you'd need?"

#### Step 4 · Your side ⏱ 2:00

**Say:**
> "This is your view. Every check I just ran: verdict, model, served by Amazon Bedrock, what was withheld, and what it cost. And this is anyone on the internet trying to forge a record in your audit log, without a token."

**Get across:**
- The registry shows field names and **counts**, never the values.
- The forge attempt gets **401**: the boundary held.

#### Step 5 · Your AI policy, enforced and on the record ⏱ 3:00

**Say:**
> "This control is your policy: Bedrock only, enforced by the AI Gateway. Sonnet runs on Amazon Bedrock, about two and a half cents a check. Now someone asks for Gemini, which Google serves, not Bedrock." *(pick Gemini, run)* "The gateway refused it, and the check ran on your approved model on Bedrock instead. That refusal happened in the gateway, not in our screen. Enforced, not promised."

**Get across:**
- Governance shows **Provider policy: Bedrock only · `only: [bedrock]` · hard filter**, Gemini struck through as **not on Bedrock · refused**, and *requested Gemini 3.5 Flash (refused: outside policy)*.
- **Simulate primary model outage:** it falls back to Haiku, **still on Bedrock**. It never leaves your policy to stay up.
- In the console: every audit row shows the model requested, the model served, the provider and the cost. **AI spend by campaign**, computed in *your* database.
- *Technical, if asked:* "model served" comes from Gateway routing, because the SDK echoes the requested model after a fallback. Cost is summed across all three steps.
- *Optional:* flip to **Bedrock preferred** to show the other side of the trade-off: Bedrock first, failover to Anthropic.

**Be precise:** the prototype applies the policy per request. In production it's pinned team-wide with the AI Gateway provider allowlist ($0.10 per 1,000 requests, Pro and Enterprise).

*Switch **Simulate primary model outage** back off, and the policy back to **Bedrock only**.*

---

## PART 3 · HOW WE GET THERE (≈ 7 min)

### 11 · What you just saw ⏱ 1:00

**Say:**
> "Let's go back to what you told us." *(tick each one)* "No restricted data reached the model. Vercel couldn't touch your database. Every check landed on your record. Only approved providers, provably: the gateway refused Gemini. AI spend in your books, by campaign. And writers went from fail to pass in two clicks."

**Ask:** "Anything on your list we haven't shown?" If yes, make it a pilot success criterion.

---

### 12 · The economics ⏱ 2:00

**Say:**
> "I haven't shown you an ROI number, because it would have been a guess about your business. So let's use yours."

**Get across:**
- Type in their drafts per month, % sent back, hours per send-back and hourly cost.
- **Only the AI cost is measured:** about **$0.025** per check on Sonnet, **$0.002** on Haiku.
- "% caught first" is the key assumption. **Don't claim it**: "That's exactly what the pilot measures."
- With the example inputs: about **$18k a month** of reviewer time against about **$20** of AI cost.

**Trade-off:** we default to Sonnet, because in a regulated setting the costly mistake is missing a subtle breach, not spending two cents. The pilot's evaluation set decides, and switching is a dropdown.

**If asked:** Haiku isn't faster (it writes longer answers), and Gemini Flash cost about 2× Sonnet on one run. Price per token doesn't predict cost per task, which is why we measure every run.

---

### 13 · The pilot ⏱ 1:30

**Say:**
> "Four weeks, one team, one channel, in shadow mode: it runs alongside your formal review, so nothing in your control process changes. We stand the API up in your AWS, with identity federated into your IAM, your own Bedrock account, and your provider policy pinned team-wide."

**Get across:**
- **Success criteria, agreed up front:**
  - share of send-backs flagged first
  - a false-flag rate writers will tolerate
  - time to approval
  - cost per approved piece
  - an audited zero restricted values reaching the model
- **You bring:** a team, an API owner, a Compliance rule owner, and 3–6 months of past review outcomes.
- **We bring:** engineering, the AI layer and weekly readouts.

**Trade-off:** shadow mode means savings are *measured*, not *realised*, during the pilot. That's evidence before reliance, the right order for a regulated firm.

---

### 14 · Next steps ⏱ 1:00

**Say:**
> "Here's a mutual plan to a decision in four weeks. It can be this short because the hard architecture questions were answered live today."

**Get across:**
- **This week:** you confirm the channel and owners; we send the API contract and security architecture.
- **Week 1:** security review and baseline, and the API in your AWS.
- **Weeks 2–3:** shadow mode, with weekly readouts.
- **Week 4:** results → go / no-go.

---

### 15 · The ask ⏱ 1:00

**Say:**
> "So our ask: a four-week pilot, on one channel, in shadow mode, against your AWS. You get faster approvals, consistent checks, AI spend in your books, and AI that only runs where you allow it. You keep your data, your registry, your record and your AWS spend. And you risk nothing in your control process."

**Close:**
> "What would you need to see to say yes to starting this week?"

*Then stop talking. Restate their answer, assign an owner, agree a date.*

---

## Keep in your back pocket

**Numbers:**
- Sonnet ~$0.025 / Haiku ~$0.002 per check.
- ~$250 per 10k checks on Sonnet.
- Runs take 5–15 s, and the boundary adds ~0.25 s.
- 16/16 Claude runs via Bedrock (on Vercel's keys).

**If they say "only Bedrock is approved, so what's the fallback?":** fallback stays inside the policy, to the next approved model on Bedrock. If Bedrock is fully down, the pre-check fails closed, the failure is written to their audit log, and drafts go to formal review as today. They lose convenience, not compliance. In production: team-wide allowlist, their Bedrock BYOK with "Fallback to Vercel Keys" off ($0.20 per 1,000 requests), and if their ZDR enforcement is on, their BYOK key marked ZDR-compliant.

**Say carefully:**
- **AWS commitment** = only with *their* Bedrock credentials.
- **"Nothing leaves"** → *restricted values* never leave; the redacted draft does.
- **OIDC → IAM** is documented but untested here.
- **"Roughly half"** is an estimate.
- **"% caught"** is not claimed.

**Gaps to name first:**
- exact-term redaction
- shared token
- code checks miss omissions
- audit log append-only by API, not by the database
- no rate limiting on the demo
- the strongest network isolation is Enterprise
