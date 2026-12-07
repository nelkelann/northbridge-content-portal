# Sales script: Vercel × Northbridge Capital

You're the Vercel seller. The room is Northbridge Capital. The goal of the meeting is **a yes to a 4-week pilot**. Everything below serves that.

- **Deck:** https://northbridge-portal-three.vercel.app/story.html (arrow keys, **F** = fullscreen, `#n` = jump to slide n)
- **Writer's portal (demo):** https://northbridge-portal-three.vercel.app
- **"Your console" (their side of the boundary):** https://northbridge-api-lime.vercel.app
- **Short read-aloud script (start here):** [SCRIPT-SHORT.md](SCRIPT-SHORT.md)
- **Long-form read-aloud narration (technical + business):** [SCRIPT.md](SCRIPT.md)
- **Bullet talking points per slide:** [TALKING-POINTS.md](TALKING-POINTS.md)
- **Depth for tough questions:** [docs/TRADEOFFS.md](docs/TRADEOFFS.md)

How to read this script:

- **SAY** lines are what you say out loud. Use them as written until they feel natural, then make them yours.
- **ASK** is a question to the room. **Stop and wait for the answer.** These are where the sale happens.
- **SHOW** is where to point. **CLICK** is exactly what to press. **⏱** is the target time.
- *Italic notes* are for you only.

**Shape: Why (≈ 9 min) → See it (≈ 11 min) → How we get there (≈ 8 min) → Q&A.**

---

## Know your room

Find out beforehand who's attending, and map them to the four stakeholder cards on slide 2. Then aim each demo beat at the person it's for.

| Who | What they care about | Their moment in the demo | Their likely objection |
|---|---|---|---|
| **Head of Marketing / Content Ops** | Speed, writer experience | Beat 2: fail → fix → pass | "Will writers actually use it?" |
| **Chief Compliance Officer** | Control, data, the record | Beat 3: the black bars; Beat 4: the audit row | "What if it says pass and it's wrong?" |
| **CTO / Head of Cloud, CRO** | Approved providers, security, proof | Beat 4: the 401; Beat 5: the gateway refuses Gemini | "Only Bedrock is approved. What's the fallback?" |
| **CFO / Finance** | AI spend in their own books | Beat 5: the audit row and spend by campaign; slide 12 | "What does this cost at scale?" |

## Before the meeting

**30 minutes before:**
1. Run scenario **01** once in the portal to warm it up, and check the run appears in the console.
2. Reset the portal controls: AI policy **Bedrock only**, model **Claude Sonnet 5.5**, **Simulate primary model outage = off**.
3. Check AI Gateway credit or budget. The demo uses about $0.15.
4. If you know any of Northbridge's real numbers (drafts per month, send-back rate), write them down for slide 12.

**Screen:** deck fullscreen in one window; browser with **Portal** and **Console** tabs in another, zoomed to 110%.

**Your anchor line (learn it):**
> "Vercel runs the AI experience. You keep custody of your data, your entitlements and your record, and that isn't a promise, it's how it's wired."

---

# PART 1 · WHY (≈ 9 min)

## Slide 1 · Title ⏱ 0:45

**SAY:**
> "Thanks for the time. The promise is in the headline: catch compliance issues before they reach review, without a single restricted value leaving your AWS. I'll spend a few minutes on what we heard and our approach, then show you a working prototype live, and finish with the economics and a pilot proposal. By the end I'll ask you for one thing: a four-week pilot."

*Saying the ask up front is deliberate. It frames everything that follows.*

→ *Press →*

## Slide 2 · What we heard ⏱ 2:00 ★ *don't rush this; it's discovery*

**SAY:**
> "Before I show you anything, I want to check we heard you right. Four teams, four non-negotiables."

*Read each quote, and look at the person it belongs to as you do.*

**ASK** (to the Marketing lead):
> "Is that right: most send-backs are for the same handful of mistakes? Roughly how many drafts a month are we talking about?"

**ASK** (to Compliance):
> "And on data: is it client names and embargoed performance that worry you most, or is there more on that list?"

*Write down any numbers they give you. You'll use them on slide 12.*

**SAY:**
> "Good. Everything I'm about to show you was designed around those four, not around the model."

→ *Press →*

## Slide 3 · The cost of standing still ⏱ 1:00

**SAY:**
> "This is the loop today. A writer drafts, it waits in the queue, and it comes back for something predictable: 'guaranteed returns', 'the best fund', a missing risk warning, a client named without consent. Rewrite, resubmit, wait again."

**SAY (right card):**
> "That costs you speed, it spends your reviewers' expert time on the obvious instead of the judgement calls, and it's inconsistent across writers. And frankly, your AI plans have been stalled by data and audit concerns, rightly."

**ASK:**
> "Which of those hurts most today?"

*Let them answer, then:* "We'll put your numbers against this after the demo."

→ *Press →*

## Slide 4 · Our approach ⏱ 1:00

**SAY:**
> "Here's the core idea. Vercel runs the parts that change fast: the portal, the orchestration and the AI. You keep the parts you're accountable for: your data, your entitlements and your regulatory record."

*Point at the orange card, and slow down:*
> "And this isn't a policy we're asking you to trust. The Vercel project holds no database credentials at all. It physically cannot reach your data except through your API, and your API decides what leaves."

→ *Press →*

## Slide 5 · How it works ⏱ 1:15

**SAY:**
> "One pre-check makes four calls into your API, always authenticated. One: your API cleans the draft, so your list of restricted names never leaves AWS. Two and three: the model asks for the Workfront request and the approved-language rules, and your API strips restricted fields before answering. Four: your API writes the record."

*Point at the bottom row:*
> "The model only ever sees redacted text. And it can only run where your policy allows: today that's Amazon Bedrock, and the gateway enforces it. Nothing is served outside your policy."

→ *Press →*

## Slide 6 · What each team gets ⏱ 1:00

*Make eye contact with each owner as you go.*

**SAY:**
> "For Marketing: rule-cited flags and one-click rewrites in the portal your writers already use. For Compliance: your rules, your registry, your log, and you can change a rule without waiting for a deploy. For Technology and Risk: your AI policy, enforced. Bedrock only, a model outside policy is refused, the record shows what ran, and no AI keys are stored anywhere. For Finance: AI spend in your books. The measured cost of every check is written to your audit log and joined to campaign in your own database, so you report from your system, not a vendor dashboard."

→ *Press →*

## Slide 7 · Why Vercel ⏱ 1:15

*This slide is for the whole room. It compares the options a compliance team actually weighs, not cloud vendors. If the CTO asks "why not build it on AWS?", use the objection answer below.*

**SAY:**
> "You have four real options. Human review alone, which is what you do today: it catches nuance, but days later. Keyword lists in the CMS: fast, but they only catch exact words, and the list drifts from your rules. A generic AI writing assistant: it catches nuance, but it uses its own idea of 'compliant', sends the draft as written, runs wherever the vendor decides, and keeps the record in the vendor's logs. Or the pre-check on Vercel."

*Run your finger down the last column:*
> "Nuance in seconds. Your live rules, read through your API. Restricted data removed inside your API first. AI only on providers you've approved, enforced by the gateway. Every check on your record, with model, provider and cost. And writers never leave the portal. On Vercel, each of those is configuration, not a project: AI Gateway for the provider policy and cost, the AI SDK for the tool loop and typed output, and Functions in the portal you already run."

*Say this exactly. It's accurate, and over-claiming here would hurt you:*
> "In the prototype, Bedrock runs on Vercel's keys. In the pilot we plug in your Bedrock credentials so it's your account and your commitment."

→ *Press →*

## Slide 8 · Built with your Risk team in the room ⏱ 1:00

**SAY:**
> "I want to be straight about what's proven and what we'd harden together. Proven today: redaction inside your API, no database access from Vercel, every check on your record, the model proposes but code decides, and Bedrock-only enforced by the gateway: a model outside policy is refused and recorded."

> "What we'd harden in the pilot, with your team: replace the prototype's shared token with short-lived credentials federated into your AWS IAM, plug in your Bedrock account, pin your provider policy team-wide with the AI Gateway allowlist so no application code can bypass it, add smarter redaction that runs in your cloud, lock the audit log to insert-only, and put SSO, rate limits and budgets on it."

*Being candid here earns trust with Risk. Don't skip it.*

→ *Press →*

## Slide 9 · What you're about to see ⏱ 0:30

**SAY:**
> "Five things, and each one answers one of your non-negotiables." *Read the five bold lines only.*

→ *Press → to slide 10. Switch to the browser.*

---

# PART 2 · SEE IT (≈ 11 min)

*Deck stays on **slide 10**. Work in the browser, **Portal** tab.*

*While a run is going (5–15 s), always narrate the **Live boundary trace**. Silence while waiting kills momentum.*

## Beat 1 · A draft goes in ⏱ 1:30 → *for Marketing*

**SAY:**
> "This is what your writers would see. Four example drafts, each tied to a Workfront request."

**CLICK:** **01 Clean email**.

**SAY, while it runs (point at the trace):**
> "Blue is Vercel, orange is your side, and the dotted line is your boundary. First: your API checks the draft for restricted content, and it's clean. Now the model is calling into your API for the Workfront request… and your approved-language rules for email… and now your API writes the record."

**SHOW:** **Pass**.

**SAY:**
> "Pass. The model didn't guess your rules. It read them from your library."

## Beat 2 · Fail → fix → pass ⏱ 2:00 → *for Marketing*

**CLICK:** **02 Guaranteed returns**.

**SAY, while it runs:**
> "A LinkedIn post promising 'guaranteed returns of 7% a year' and calling it risk-free. I suspect you've seen this one before."

**SHOW:** **Fail**. **CLICK** the first flag.

**SAY:**
> "Every flag cites your rule ID, quotes the exact words, and gives a compliant rewrite. Click it, and the draft jumps to the problem."

**CLICK:** **Apply N fixes**, then **Re-run pre-check**.

**SAY, while it runs:**
> "Your writer fixes it *before* it ever reaches your reviewers. Missing disclosures go in word for word from your library."

**SHOW:** **Pass**.

**ASK** (to the Marketing lead, as a trial close):
> "If your writers had this before submitting, what would that do to your send-back rate?"

*If it doesn't pass: "The second pass caught something new; it re-reads the whole draft," and move on.*

## Beat 3 · Your data never reaches the model ⏱ 2:30 → *for Compliance* ★ *the moment that wins the deal; slow down*

**CLICK:** **04 Tricky: restricted client name**.

**SAY:**
> "Now the one that matters to you. A newsletter that names a confidential client, Halvorsen Pension Trust, and quotes an embargoed 11.2% return."

**SHOW:** the first hop in the trace.

**SAY:**
> "Before anything left your cloud, your API replaced two things: the client name and the unreleased figure."

**SHOW:** the `getRequestContext` hop.

**SAY:**
> "And when the model asked for the Workfront record, your API stripped the client and the performance fields before answering."

**CLICK:** **Model's view**.

**SAY (pause after it):**
> "This is exactly what the model received. Those black bars are your client and your figure. The model never saw them."

**SHOW:** the **NB-CONF-001** flags.

**SAY:**
> "And it still caught the breach. It knows a confidential client was named, without ever knowing who. And it won't offer a one-click fix, because it never saw the original words. A human makes that edit."

**ASK** (to Compliance, as a trial close):
> "Is that the level of control you'd need to be comfortable?"

*Listen. If there's a "but", that's your real objection. Note it and answer it in Q&A.*

## Beat 4 · Your side of the boundary ⏱ 2:00 → *for Compliance and the CTO*

**CLICK:** the **Console** tab.

**SAY:**
> "This is your view, from inside your boundary. Every check I just ran is here: verdict, model, served by Amazon Bedrock, what was withheld, and what it cost. It updates live."

**SHOW:** **Restricted-data registry**.

**SAY:**
> "This is the registry your Compliance team would own. Even this page shows only field names and *counts*, never the values."

**CLICK:** **POST /api/audit (forge a record)**.

**SAY:**
> "And this is anyone on the internet trying to write a fake record into your audit log without a token. Blocked."

→ *Switch back to the **Portal** tab.*

## Beat 5 · Your AI policy, enforced and on the record ⏱ 3:00 → *for the CTO, Risk and Finance*

**SHOW:** the **Northbridge AI policy · enforced by AI Gateway** control above the model picker. It's set to **Bedrock only**.

**SAY:**
> "You told us AI can only run on providers you've approved, and today that's Bedrock. Here's that policy. It's not a setting in our app. It's a hard filter in the AI Gateway."

**CLICK:** **02 Guaranteed returns**. Scroll to **Governance**.

**SHOW:** **Provider policy: Bedrock only · `only: [bedrock]` · hard filter**, and **Model served: Claude Sonnet 5.5 via Amazon Bedrock**.

**SAY:**
> "Claude Sonnet, served by Amazon Bedrock, under your policy. This check cost about two and a half cents, and that's in your audit log."

**CLICK:** choose **Gemini 3.5 Flash**. **SHOW:** its tile now reads **Outside policy · gateway will refuse**. **CLICK:** **Run pre-check**.

**SAY, while it runs:**
> "Now someone asks for a model that isn't on your approved list. Gemini is served by Google, not Bedrock."

**SHOW:** **Routing**: Gemini struck through, **not on Bedrock · refused** → Sonnet @ bedrock. Then **Model served**: *requested Gemini 3.5 Flash (refused: outside policy)*.

**SAY (to Risk, slowly):**
> "The gateway refused it, and the check ran on your approved model on Bedrock instead. That refusal happened in the gateway, not in our screen. Enforced, not promised. And the record shows what was asked for and what actually ran."

**CLICK:** choose **Claude Sonnet 5.5**, switch **Simulate primary model outage** on, **Run pre-check**.

**SAY:**
> "And if a model on Bedrock is unavailable?"

**SHOW:** struck-through Sonnet → **Haiku @ bedrock**, plus the **fallback** badge.

**SAY:**
> "It moves to the next approved model, still on Bedrock. It never leaves your policy to stay up."

**CLICK:** switch **Simulate primary model outage** **off**. *Don't forget.*

**CLICK:** the **Console** tab. **SHOW:** the newest audit rows, then **AI spend by campaign**.

**SAY (to Finance):**
> "Every one of those runs is on your record: the model requested, the model served, the provider and the cost. And here it is rolled up by campaign, in your own database. That's AI spend in your books, not in a vendor dashboard."

*Optional, if Risk is engaged (≈ 30 s):* switch the policy to **Bedrock preferred** and say:
> "If you'd rather stay up than stay on Bedrock, this is the other setting: Bedrock first, with failover to Anthropic. Placement or resilience is your policy choice, and it's one setting." *Switch back to **Bedrock only**.*

→ *Switch to the deck. Press → to slide 11.*

---

# PART 3 · HOW WE GET THERE (≈ 8 min)

## Slide 11 · What you just saw ⏱ 1:00

**SAY:**
> "Let's go back to what you told us." *Run your cursor down the left column, and tick each one aloud:* "Data can't reach a model: you saw the black bars. Vercel can't touch your database: you saw the 401. Every check on your record: you saw it appear in your console. Only approved providers, provably: you saw the gateway refuse Gemini, and the record show what ran. AI spend in your books: you saw it by campaign, in your console. Writers move faster: fail to pass in two clicks."

**ASK:**
> "Is there anything on your list we haven't shown you?"

*If they name something, write it down and say: "Let's make that a pilot success criterion."*

→ *Press →*

## Slide 12 · Let's put your numbers in ⏱ 2:00 ★ *make it theirs*

**SAY:**
> "These inputs are examples. Let's use yours."

**CLICK** into the inputs and type **their** numbers as they give them:
- **ASK:** "How many drafts go to review each month?" → *Drafts submitted per month*
- **ASK:** "Roughly what share come back for the predictable stuff?" → *% sent back*
- **ASK:** "How many hours does a send-back cost, writer plus reviewer?" → *Hours lost*
- **ASK:** "What's a fair loaded hourly cost?" → *Loaded cost per hour*

*If they don't know, keep the defaults and say: "Let's use conservative placeholders, and the pilot will measure the real ones."*

**SHOW:** **Value / month** against **AI cost / month**.

**SAY:**
> "The AI cost is the one number here that's measured, not estimated: about two and a half cents a check on Sonnet. Even with conservative assumptions, it's a rounding error against the reviewer time you get back."

**CLICK:** switch **Model** to **Haiku**.

**SAY:**
> "And if Haiku proves good enough in the pilot, it's twelve times cheaper again."

*Don't claim the "% caught" number. Say:* "That's the number the pilot proves."

→ *Press →*

## Slide 13 · The pilot ⏱ 1:30

**SAY:**
> "So here's what we propose. Four weeks, one team, one channel. It runs in **shadow mode**, alongside your formal review, so nothing in your control process changes. We stand the API up in *your* AWS, with credentials federated into your IAM, your own Bedrock account, and your provider policy pinned team-wide."

**SAY (middle card):**
> "We agree success criteria with you up front: how many reviewer send-backs it caught first, a false-flag rate your writers can live with, time to approval, cost per approved piece, and an audited zero restricted values in model inputs."

**SAY (right card):**
> "From you: a pilot team, an API owner, a Compliance rule owner, and a few months of past review outcomes so we can measure against reality. From us: the engineering, the AI layer and weekly readouts."

→ *Press →*

## Slide 14 · Next steps ⏱ 1:00

**SAY:**
> "This is how we'd get to a decision in four weeks. This week, you confirm the channel and owners, and we send the API contract and security architecture for your Risk review. Week one, security review and the baseline. Weeks two and three, live in shadow mode. Week four, results against the criteria and a go or no-go."

→ *Press →*

## Slide 15 · The ask ⏱ 1:00 ★ *ask, then stop talking*

**SAY:**
> "So, our ask: a four-week pilot on one channel, in shadow mode, against your AWS. You get faster approvals, consistent checks, AI spend in your books, and AI that only runs where you allow it. You keep your data, your registry, your record and your AWS spend. And you risk nothing in your control process."

**ASK (then stay silent until someone answers):**
> "What would you need to see to say yes to starting this week?"

*Whatever they say is your next step. Restate it, assign an owner, and agree a date before you leave the room.*

---

## Objection handling

Answer briefly, then check: "Does that address it?"

| Objection | Answer |
|---|---|
| **"Why not build it ourselves on AWS?"** | "You could. Your data stays in AWS either way. The question is who builds and runs everything above it: the provider policy and its audit trail, the typed tool loop, cost written to your record, and the writer experience. On Vercel that's configuration, and it ships in the portal you already run. The pilot will show you how much code you *didn't* write." |
| **"Only Bedrock is approved. What's the fallback?"** | "Bedrock only is the default you just saw. Fallback stays inside it: if a model is unavailable, the next approved model on Bedrock takes over. In production we pin the policy team-wide with the AI Gateway provider allowlist, so no app code can bypass it, and use your Bedrock credentials with 'Fallback to Vercel Keys' off, so every request runs on your account. If Bedrock is fully down, the pre-check fails closed, the failure is written to your audit log, and drafts go to formal review exactly as today. You lose convenience, not compliance." |
| **"We can't let data leave AWS."** | "It doesn't. Redaction runs in your API before anything leaves, and you saw the exact text the model received. In the pilot we federate auth into your IAM and use your Bedrock account." |
| **"What if it says pass when it shouldn't?"** | "It's a *pre*-check. Formal review stays, which is why the pilot runs in shadow mode. The pilot measures exactly how often it misses, against your reviewers' real decisions, before you rely on it." |
| **"So what *does* leave our AWS?"** | "Restricted values never leave, because they're removed in your API first. The redacted draft does pass through Vercel to the model, so we only route to zero-retention, no-training models. With your Bedrock credentials the inference runs on your AWS account, and we'd set regional inference to your residency policy in the pilot." |
| **"Does our data train the models?"** | "We only route to models flagged zero data retention and no training in the AI Gateway catalogue, and the model only ever sees redacted text." |
| **"What does it cost at scale?"** | "About two and a half cents a check on Sonnet, measured, or about $250 per 10,000 checks, and roughly a tenth of that on Haiku. Platform pricing is in the commercial proposal." |
| **"Is our AWS commitment used?"** | "Yes, once your Bedrock credentials are plugged in, which we do in the pilot. Tokens bill to your AWS account with no markup. In today's prototype it runs on Vercel's Bedrock keys." |
| **"Security will take months to review."** | "That's why week one is the security review, and we send the architecture this week. The surface is small: four HTTPS endpoints you own, and no data store on our side." |
| **"Writers won't adopt another tool."** | "It's not another tool. It's a button in the portal they already use, and it gives them rewrites, not just red lights." |

## If something goes wrong live

| What happens | What to do |
|---|---|
| First run is slow | "First request after a quiet period warms up," and keep narrating the trace. |
| A run errors | Open the console: "Even failures land on your record." Then switch to **Haiku** and re-run. |
| A result differs from the card | "That's model variability, and it's why code checks every result." *Show Governance → Guardrails.* |
| Fix → re-run doesn't pass | "The second pass re-reads everything and caught something new," and move on. |
| No network at all | Stay in the deck. Slide 11 summarises the proof, and screenshots are in `docs/screenshots/`. |

## If you only have 15 minutes

Keep: **slides 1, 2, 4, 7 · Beat 2 · Beat 3 · Beat 4 · Beat 5 (Gemini refusal only, 30 s) · slides 12, 13, 15.**
Cut: slides 3, 5, 6, 8, 9, 14 · Beat 1 · the outage and spend parts of Beat 5.

## Numbers to know cold

| | |
|---|---|
| Cost per check | Sonnet ~$0.025 · Haiku ~$0.002 · Gemini Flash ~$0.049 (one run) |
| 10,000 checks | ~$250 Sonnet · ~$21 Haiku |
| Run time | 5–15 s; the boundary adds ~0.25 s (2–6%) |
| Claude runs via Bedrock | 16 / 16 so far (on Vercel's Bedrock keys; your keys via BYOK in the pilot) |
| Provider policy | Bedrock only = hard filter (`only`); team-wide allowlist in production = $0.10 per 1,000 requests |
| BYOK | Zero token markup; "Fallback to Vercel Keys" off = $0.20 per 1,000 requests |
| Pilot | 4 weeks · 1 channel · shadow mode · your AWS |
