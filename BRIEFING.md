# Presenter script: Tell → Show → Tell

This is a word-for-word script. Follow it in order.

- **Deck:** https://northbridge-portal-three.vercel.app/story.html (arrow keys to move, **F** for fullscreen, **#n** in the URL jumps to slide n)
- **Portal (the Show):** https://northbridge-portal-three.vercel.app
- **Northbridge console:** https://northbridge-api-lime.vercel.app
- **Deep trade-off reference for Q&A:** [docs/TRADEOFFS.md](docs/TRADEOFFS.md)

How to read this script:

- **SAY** lines are what you say out loud. Use them as written until they feel natural, then paraphrase.
- **SHOW** is where to point. **CLICK** is exactly what to press.
- **⏱** is the target time for that block. **→** is your transition line to the next block.
- *Italic notes* are for you only. Don't say them.

**Total: ~25 minutes + Q&A.** Tell 1 ≈ 8 min · Show ≈ 11 min · Tell 2 ≈ 6 min.

---

## Before you start

### 30 minutes before

1. Open the **portal** and run scenario **01 Clean email** once. *This warms the cold start, so the first real run isn't slow.*
2. Open the **console** and check that the run you just did appears at the top.
3. In the portal, set the controls back to: **Claude Sonnet 5.5**, **Prefer Amazon Bedrock = on**, **Simulate primary outage = off**.
4. Check AI Gateway credit or budget in the Vercel dashboard. *Each Sonnet run costs about $0.025; the full demo uses roughly $0.15.*

### Screen layout

- **Window 1:** the deck, fullscreen (press **F**), on slide 1.
- **Window 2:** a browser with two tabs, **Portal** then **Console**. Zoom the browser to **110%** so people can read it.
- Keep the deck on slide 10 (**Live demo**) while you switch windows, so the room sees where you are in the story.

### Your one-sentence anchor (learn this)

> "Vercel owns the experience, the orchestration and the AI. Northbridge owns the data, the entitlements and the record, and the boundary between them is enforced by configuration, not convention."

---

# PART 1 · TELL (≈ 8 min)

## Slide 1 · Title ⏱ 0:30

**SHOW:** the title slide.

**SAY:**
> "I'm going to walk you through a prototype I built for Northbridge Capital, a governed AI compliance pre-check for their content supply chain. I'll do it in three parts: first the customer, the problem and where Vercel fits, including the trade-offs I made. Then I'll show it live on public URLs. Then I'll come back and tell you what we proved, what it costs and what I'd change before it touches real data."

→ *Press →*

## Slide 2 · The customer ⏱ 1:00

**SHOW:** the four tiles, left to right.

**SAY:**
> "Northbridge is a large, regulated asset manager. Marketing produces thousands of fund communications a year (emails, social posts, landing pages) through a content supply chain on Adobe Workfront."

*Point at each tile:*
> "Their content portal is already on Vercel. Their systems of record (Workfront data, entitlements, regulatory records) live in AWS, and they have committed AWS spend. Every financial promotion goes through formal compliance review. And there are four teams with a stake: Marketing wants speed, Compliance wants control, Finance wants to know what things cost, and Risk wants resilience."

→ "So what's going wrong?" *Press →*

## Slide 3 · The problem ⏱ 1:15

**SHOW:** left card first, then right card.

**SAY (left card):**
> "Today a writer drafts, then queues for formal review. And most rejections are for the same handful of reasons: guaranteed-return language, superlatives like 'the best fund', missing risk warnings, naming a client without consent. Every round trip costs days, on problems a machine could catch."

**SAY (right card):**
> "So why haven't they just added AI? Four reasons. One: the data that makes the check useful (client names, mandates, embargoed performance) can't leave their cloud; some of it is potential inside information. Two: every AI-assisted check has to be auditable in *their* systems. Three: they're AWS-committed and want to use Bedrock. Four: Finance can't attribute AI cost, and Risk doesn't want a single-model dependency."

**SAY (bottom line):**
> "So the goal is: catch the predictable problems *before* formal review, without moving a single restricted value out of their cloud."

→ "That leads to one design rule." *Press →*

## Slide 4 · The design rule ⏱ 0:45

**SHOW:** the gradient box, then the three cards.

**SAY:**
> "Vercel owns presentation, orchestration and the AI experience. Northbridge owns data, entitlements and regulatory records. In practice: the browser only talks to Vercel, and Vercel only talks to Northbridge's API, never their database."

*Point at the orange card. This is the line to land:*
> "And this isn't a convention. The portal project on Vercel has **no database credentials at all**. It couldn't break the rule if it tried."

→ "Here's what that looks like for one check." *Press →*

## Slide 5 · Architecture ⏱ 1:30

**SHOW:** trace the diagram left to right with your cursor, then the four numbered cards.

**SAY:**
> "The writer works in the portal, a Next.js app on Vercel. When they run a check, a Vercel Function orchestrates it with the AI SDK, and it crosses the boundary four times, always over HTTPS with a token."

*Point at each card in turn:*
> "**One:** the draft goes to Northbridge's API to be redacted *there*, so the list of restricted names never leaves their cloud. **Two and three** are tools the model calls: fetch the Workfront request (restricted fields already stripped) and fetch the approved-language rules for that channel. **Four:** their API writes the audit record into their database."

*Point at the bottom row:*
> "The model only ever sees redacted text. Model calls go through Vercel AI Gateway, which prefers Amazon Bedrock, so their AWS commitment keeps working, and falls back to Anthropic or Google if needed."

*Say this honestly:*
> "One thing to be clear about: in the real design, the Northbridge API is API Gateway plus Lambda in their AWS. In the prototype it's a second Vercel project, so the boundary is real and you can click it. The portal only depends on the HTTP contract."

→ *Press →*

## Slide 6 · What Vercel brings ⏱ 1:00

**SHOW:** read down the right-hand column ("Who it serves"); don't read every cell.

**SAY:**
> "I wanted every product to earn its place against a stakeholder need. Next.js and Functions give Marketing fast, live feedback. The AI SDK gives Compliance rule-cited, typed results they can check. AI Gateway does two jobs: routing, which gives Risk failover and lets IT keep Bedrock, and spend, which gives Finance a cost on every single check. OIDC means there's no AI API key stored anywhere. And the database integration is attached only to the customer-API project, which is how the boundary is enforced."

→ *Press →*

## Slide 7 · What stays with Northbridge ⏱ 0:45

**SAY:**
> "Equally important is what Vercel *doesn't* take. Data and entitlements stay with them, including the definition of what's restricted. The regulatory record stays with them, in their database, written by their API. And inference runs on Bedrock first. The seam is four HTTP endpoints, so moving from this prototype to their real AWS API is a URL and an auth change."

→ "Every design has costs, so here are mine." *Press →*

## Slide 8 · Trade-offs ⏱ 1:30

*Don't read all six. Do these three in full, then gesture at the rest.*

**SAY (top-left, separate API):**
> "I put a separate API between Vercel and the data, rather than letting the portal read Postgres. That's an extra network hop, but I measured it: about 2 to 6 percent of run time. The model is the other 95."

**SAY (top-middle, redact at source):**
> "I redact inside Northbridge's API, not in the portal and not with a prompt instruction. Redacting in the portal means shipping the client list to Vercel, which is itself a leak, and a prompt instruction still *shows* the model the data. The cost: it's literal matching, so a paraphrase like 'a large Norwegian pension trust' would get through. That's the biggest functional gap, and I'll come back to it."

**SAY (top-right, tool calling):**
> "And I used model-driven tool calling rather than prefetching everything. It's extensible, and the tools are the only path to customer data. But honestly, for this exact flow it costs three model calls instead of one, and that's my first optimisation."

**SAY (wrap):**
> "The other three are the shared token, which is a prototype shortcut I'd replace first; Bedrock-first rather than Bedrock-only, which keeps failover; and the model proposes but code decides the verdict. Happy to go into any of them."

→ "Let me show you." *Press →*

## Slide 9 · Demo agenda ⏱ 0:30

**SAY:**
> "Five things you're about to see, and what each one proves." *Read the five bold lines only, not the right-hand column.*

→ *Press → to slide 10, then switch to the browser window.*

---

# PART 2 · SHOW (≈ 11 min)

*Deck stays on **slide 10 · Live demo**. Work in the browser window, **Portal** tab.*

*While a run is in progress (5–15 s), always narrate the **Live boundary trace**. Never wait in silence.*

## Beat 1 · Clean email passes ⏱ 1:30

**SAY (before clicking):**
> "This is the writer's view. Four canned drafts across the top, each tied to a Workfront request."

**CLICK:** scenario card **01 Clean email**.

**SHOW, while it runs:** the **Live boundary trace** on the right.

**SAY, as the trace lights up:**
> "Blue lane is Vercel, orange lane is Northbridge, and the dotted line is the boundary. First hop: redact, and their API found nothing restricted. Now the model loop has started on Vercel… it's calling `getRequestContext`, which crosses into Northbridge… and `getApprovedLanguage`, which loads the seven rules for email… and the audit write."

**SHOW, when it finishes:** the green **Pass** card.

**SAY:**
> "Pass. The model didn't guess the rules. It fetched them from Northbridge's library through a tool, and returned a typed result."

→ "A clean pass isn't very interesting, so let's break something."

## Beat 2 · Fail → fix → pass ⏱ 2:00

**CLICK:** scenario **02 Guaranteed returns**.

**SAY, while it runs:**
> "This is a LinkedIn post promising 'guaranteed returns of 7% a year' and calling it risk-free."

**SHOW, when done:** the red **Fail** card with high-severity flags.

**CLICK:** the first flag card.

**SAY:**
> "Every flag cites a rule ID from their library, quotes the exact excerpt, and suggests a compliant rewrite. When I click a flag, the draft jumps to it." *The left panel switches to "Model's view" and the excerpt pulses.*

**CLICK:** **Apply N fixes** (top of the flag list), then **Re-run pre-check** (bottom right of the draft panel).

**SAY, while it re-runs:**
> "This is the bit writers actually care about. It's not a red light, it's a rewrite. Missing disclosures get inserted word for word from the rules library."

**SHOW:** **Pass**.

**SAY:**
> "Fail to pass in two clicks."

*If it doesn't pass (LLM variance): "Second pass caught something new. That's the model reading the whole draft again," then move on.*

→ "Now the important one."

## Beat 3 · The boundary moment ⏱ 2:30 ★ *the key beat; slow down*

**CLICK:** scenario **04 Tricky: restricted client name**.

**SAY, before it finishes:**
> "This draft is an institutional newsletter that names a confidential institutional client, Halvorsen Pension Trust, and quotes an embargoed return of 11.2%. Both are restricted."

**SHOW:** the **first hop** in the trace (Redact draft).

**SAY:**
> "Look at the very first hop. Northbridge's API replaced two restricted categories before anything left their cloud: a client name and an unreleased figure."

**SHOW:** the `getRequestContext` hop.

**SAY:**
> "And when the model fetched the Workfront record, their API stripped two more fields: the client name and the unreleased performance. Different mechanism, same rule."

**CLICK:** the **Model's view** tab, if it isn't already showing.

**SAY:**
> "This is literally the text the model received. The client and the figure are black bars. The model never saw them."

**SHOW:** the **NB-CONF-001** flags.

**SAY:**
> "And it still flags a confidentiality breach. It knows a client was named without knowing who."

**SHOW:** the greyed-out **Apply fix** on those flags.

**SAY:**
> "Notice I can't one-click fix these. The model never saw the original wording, so a human has to. That's the right behaviour."

**SAY (the line to land):**
> "Redaction isn't in the portal and it isn't a prompt. It runs in Northbridge's API, from a registry in their database. Compliance can add a restricted term tomorrow without a Vercel deploy."

→ "Let's look at it from their side."

## Beat 4 · Northbridge's side ⏱ 2:00

**CLICK:** the **Console** tab.

**SHOW:** **Boundary activity** (bottom table).

**SAY:**
> "This is Northbridge's view. The runs I just did are at the top: verdict, model, served by Amazon Bedrock, how many items were withheld, and what each one cost. It refreshes every five seconds."

**SHOW:** **Restricted-data registry** (right).

**SAY:**
> "Here's the registry that drove the redaction. Even this page shows only field names and *counts* of restricted terms, never the values."

**CLICK:** **POST /api/audit (forge a record)** in *Try the boundary without a token*.

**SAY:**
> "And this is me, from the browser, with no token, trying to forge an audit record. 401. The boundary held."

**SHOW:** the KPI tile **Portal DB access: None**.

→ *Switch back to the **Portal** tab.* "Last thing: models and money."

## Beat 5 · Models, failover, cost ⏱ 3:00

**CLICK:** scenario **02 Guaranteed returns**.

**SAY, while it runs:**
> "Back to the guarantees draft on Claude Sonnet."

**SHOW, when done:** scroll down to **Governance · this run**.

**SAY (Model served tile):**
> "Model served: Claude Sonnet, via **Amazon Bedrock**. The provider order is Bedrock first, then Anthropic direct. Their AWS commitment keeps working."

**SAY (Cost tile):**
> "And this check cost about two and a half cents. That number is on every run, and it's written into *their* audit log."

**CLICK:** scroll up, choose **Claude Haiku 5.5** in the model selector, click **Run pre-check**.

**SAY, while it runs:**
> "Now I switch the model. No code change. It's one string in the request, and the gateway does the rest."

**SHOW:** Governance → **Cost** tile.

**SAY:**
> "Same flags on this draft, about **twelve times cheaper**. That's a decision the business can make with evidence."

**CLICK:** choose **Claude Sonnet 5.5** again, switch **Simulate primary outage** on, click **Run pre-check**.

**SAY, while it runs:**
> "Now I'm making the primary model unreachable, as if Sonnet were down."

**SHOW:** Governance → **Routing through AI Gateway**: the struck-through Sonnet attempt → Haiku @ bedrock, plus the **fallback** badge.

**SAY:**
> "The gateway tried Sonnet, it failed, and it fell through to the next model on the list, still on Bedrock. The content pipeline didn't stop, and the audit record shows both attempts. Fallback order is configuration, not application code."

**CLICK:** switch **Simulate primary outage** off. *Don't skip this; it's easy to forget.*

**CLICK:** the **Console** tab, then **AI spend by campaign**.

**SAY:**
> "And for Finance: every gateway call is tagged with the Workfront request, and the cost is joined to the campaign *in their own database*. Spend by campaign, without anyone needing a Vercel login."

→ *Switch to the deck window. Press → to slide 11.* "So what did we just prove?"

---

# PART 3 · TELL (≈ 6 min)

## Slide 11 · What we proved ⏱ 1:15

**SHOW:** run your cursor down the table.

**SAY:**
> "Six outcomes, and you saw the evidence for each one. Restricted data never reached the model: the black bars. The portal can't touch the database: no credentials, and a 401. Every check is a record: the audit number in the portal matched the row in their console. Flexibility: three models from a dropdown. Resilience: the simulated outage. And cost per check and per campaign."

→ *Press →*

## Slide 12 · By the numbers ⏱ 1:30

**SAY (tiles):**
> "All measured on production. Every Claude run was served by Bedrock. A check costs about two and a half cents on Sonnet and a fifth of a cent on Haiku, so 10,000 checks a month is about $250, or about $21 on Haiku."

**SAY (Gemini line):**
> "One surprise: Gemini Flash cost *twice* as much as Sonnet on the same draft. List price per token doesn't predict cost per task, which is exactly why I measure cost on every run instead of estimating."

**SAY (left chart):**
> "Where does the time go? About 98% is the model. Northbridge's API hops are a quarter of a second. So the boundary isn't what makes it slow."

**SAY (right chart):**
> "And cheaper isn't faster: Haiku was slightly slower here because it writes longer answers. The real speed lever is fewer model round trips, which is my first change."

→ *Press →*

## Slide 13 · What I'd change ⏱ 1:30

*Say this with confidence. Naming your own gaps reads as ownership.*

**SAY:**
> "Here's what I'd change before this touches real data, in order. **One:** replace the shared token with Vercel OIDC tokens federated into AWS IAM: short-lived, scoped to this project, no stored secret. **Two:** cut model round trips. Prefetch the context that's always needed, cache the rules, keep tools for real choices. **Three:** deeper redaction, entity detection to catch paraphrases, but still *inside* their cloud. **Four:** make the audit log insert-only at the database level, and fail closed if the write fails. **Five:** SSO, rate limits and budgets. **Six:** choose the default model on evidence, with an eval set of their historical approved and rejected drafts."

→ *Press →*

## Slide 14 · Path to production ⏱ 1:00

**SAY:**
> "I'd do it in three phases. A two-to-four-week pilot: the four endpoints in their real AWS, federated auth, one team, one channel, running in shadow mode next to formal review, so there's no risk to the control. Then prove value: build the eval set from the pilot, optimise cost and latency, and add a human-in-the-loop 'send to formal review' step as a durable Vercel Workflow. Then scale to all channels, with Compliance owning rules and restrictions as data."

→ *Press →*

## Slide 15 · Close ⏱ 0:30

**SAY (slowly):**
> "So in one line: Vercel took the parts that change fast, which are the experience, the orchestration, model choice and cost visibility. Northbridge kept the parts they're accountable for: the data, the entitlements and the record. My proposed next step is a two-to-four-week pilot on one channel, in shadow mode, against their real AWS API. Happy to take questions."

*Stop talking. Leave slide 15 up during Q&A.*

---

## If something goes wrong

| What happens | What you say / do |
|---|---|
| First run is slow (>15 s) | "That's a cold start on the first request. I'll say more about how the runtime handles that if you're interested." *Keep narrating the trace.* |
| A run errors (Gateway credit or budget) | "Good moment to show the record still captures it." *Open the console: failed runs are logged as `error`.* Then switch to **Haiku** and retry. |
| A verdict differs from the card's "Expect" | "LLM variance. Here's what keeps it honest." *Scroll to Governance → **Guardrails**.* |
| Fix → re-run doesn't pass | "Second pass caught something new," and move on. *Scenario 2 went fail → pass when tested on production.* |
| Console doesn't show the new run | Reload once. It auto-refreshes every 5 s. |
| Total failure / no network | Use the deck: slides 11–12 carry the evidence. Screenshots are in `docs/screenshots/`. |

## If you only have 15 minutes

Cut: slide 6 (say one line instead: "every product maps to a stakeholder need") · slide 7 · slide 9 · Beat 1 (go straight to Beat 2) · Beat 4's registry · slide 14. Keep: **slide 5, slide 8, Beat 3, Beat 5's outage, slide 13.**

---

## Q&A: the eight most likely questions

Give the short answer first. Go to [docs/TRADEOFFS.md](docs/TRADEOFFS.md) only if they push.

1. **"Isn't the extra API hop slow?"** → "About 2–6% of run time. I measured it; slide 12. The model is the rest."
2. **"How would auth really work?"** → "OIDC tokens from Vercel federated into AWS IAM: short-lived, scoped to the project and environment, no stored secret. Plus private connectivity for the allow-list. I'd call that the recommended direction; I haven't tested the IAM trust policy in this prototype."
3. **"What stops the model leaking data?"** → "It never receives it. Redaction runs before the model, in their API. You saw the exact text it received."
4. **"What if it says pass when it shouldn't?"** → "The guardrails catch inconsistency, not omission. That's why it's a *pre*-check and formal review stays. The eval set in phase 2 measures the miss rate."
5. **"Why not call Bedrock directly?"** → "You could. AI Gateway adds one API across providers, failover across models *and* providers, cost on every call, and OIDC, while Bedrock stays the preferred provider underneath. It augments; it doesn't replace."
6. **"Can Compliance change rules without engineering?"** → "Yes. Rules and restrictions are rows in their database. The portal reads them on every request."
7. **"How do you know which model made a decision months from now?"** → "The audit row stores requested model, served model, provider, every routing attempt and the gateway generation IDs."
8. **"What would you do with more time?"** → "Cut model round trips and cache the rules, build the eval set, then the human-review Workflow."

## Numbers to have in your head

| | |
|---|---|
| Cost per check | Sonnet ~$0.025 · Haiku ~$0.002 · Gemini Flash ~$0.049 (one run) |
| 10k checks/month | ~$250 Sonnet · ~$21 Haiku |
| Run time | 5–15 s; ~95–98% is the model |
| Boundary overhead | ~0.25 s per run (2–6%) |
| Model calls per run | 3 (two tools + structured output) |
| Claude runs via Bedrock | 16 / 16 (3 after a simulated outage) |
| Repo | 9 rules · 4 Workfront requests · 2 restricted fields · 5 restricted terms · 17 decisions logged · 24 `DECISION:` comments |
