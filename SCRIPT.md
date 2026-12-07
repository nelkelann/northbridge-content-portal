# Read-aloud script: story.html, slide by slide

This is a paragraph script to read while you present the deck at **https://northbridge-portal-three.vercel.app/story.html**. It covers both the business case and the technical detail. It's the long-form companion to [BRIEFING.md](BRIEFING.md), which has the stage directions (what to click, the questions to ask the room, timings).

**How to use it**

- Read each slide's paragraphs in order. Paragraphs marked **[Technical depth]** are for technical audiences (CTO, architects, security). Skip them for a business-only room.
- *Italic lines* are stage cues. Don't read them aloud.
- Read in full, this runs to about **35–40 minutes**. Without the technical-depth paragraphs, it's about **25 minutes**.
- Every number here was measured on the deployed prototype. If you change the build, re-check the numbers.

---

## Part 1 · Why

### Slide 1 · Title: "Catch compliance issues before they reach review, without a single restricted value leaving your AWS"

Thank you all for the time today. I want to start with the promise, because everything in the next half hour is evidence for it. We believe Northbridge can put AI in front of your compliance process, catching the predictable problems in marketing copy before a draft ever reaches your formal review queue, and do it without a single restricted value leaving your AWS environment. That second half of the sentence isn't a caveat. It's the design principle the whole solution was built around, because we know that for a regulated asset manager the question was never "can AI read a draft?" It was always "can AI read a draft without creating a data, audit or concentration risk we'd have to explain to our regulator?"

The session has three parts. First, I'll play back what we heard from your teams, put a shape around what the current process is costing you, and walk you through our approach and why we think Vercel is the right layer for it. Second, I'll show you a working prototype, live on public URLs, not a slideware mock-up. You'll see a real draft go through, you'll see your restricted data being withheld, and you'll see your side of the boundary. Third, we'll go through the economics using your own numbers, and I'll propose a low-risk way to prove this in your environment. I'll be upfront that at the end I'm going to ask you for one thing, a four-week pilot, so you can judge everything you see against that.

*One note before you move on:* the prototype uses fictional Northbridge data throughout (fictional clients, figures and rules), and platform pricing is covered separately in the commercial proposal.

### Slide 2 · What we heard from you

Before I show you anything, I want to make sure we've understood you correctly, because if we've got the problem wrong, nothing after this slide matters. We heard four distinct voices, and each one came with a non-negotiable.

From Marketing, we heard that writers wait days for review, and that most send-backs are for the same small set of mistakes. So the cost isn't one big failure; it's a constant tax of rework on predictable issues. From Compliance, we heard two things that are really one principle: client names and embargoed performance must never be sent to a model, and every check has to be on your record, not in a vendor's logs. From Technology and Risk, we heard that your data and identity stay in AWS, that Bedrock is your preferred route to models, and that you won't accept a single-model dependency, because if one provider has a bad day, your content pipeline shouldn't stop. And from Finance, we heard that if AI goes into production, you need to see what it costs per piece of content, attributable to campaigns.

What I'd point out is that only one of those four is about the AI itself. The other three are about custody, control and accountability. That told us the hard part of this problem isn't choosing a model. It's designing a system where the model is the least privileged participant. *Pause here and confirm with the room. See BRIEFING.md for the questions to ask.*

### Slide 3 · The cost of standing still

Let me describe the loop as we understand it today. A writer drafts a piece against a Workfront request and submits it. It sits in the formal compliance queue. When a reviewer gets to it, a large share come back for things that are entirely predictable: "guaranteed returns", "risk-free", "the best fund in Europe", a missing capital-at-risk warning, a missing past-performance disclaimer, or an institutional client named without consent. The writer rewrites, resubmits, and waits again. Each loop is measured in days, and campaign dates slip.

The cost of that shows up in four places. The obvious one is speed: days per round trip on issues that software could flag in seconds. The second is expert time: your reviewers are skilled people, and every hour they spend catching a missing risk warning is an hour not spent on the genuine judgement calls that actually need a human. The third is consistency: when the same rule is applied by different people across different channels, you get variation, and variation is itself a compliance risk. And the fourth is strategic. Your AI plans have, quite rightly, been held back by data and audit concerns. Standing still has a cost too: the efficiency you're not capturing, and the internal teams who may start reaching for unsanctioned tools because the sanctioned path doesn't exist yet.

I'm deliberately not putting numbers on this slide, because they'd be our guesses about your business. After the demo, we'll put your actual volumes and rates into a calculator together, and you can judge the economics on your own terms.

### Slide 4 · Our approach: "Vercel runs the AI experience. You keep custody."

Here is the core idea, and it's simple enough to fit on one line. Vercel runs the parts that change fast: the writer-facing portal, the orchestration of each check, and the AI layer itself, including which model is used and how requests are routed. Northbridge keeps the parts it's accountable for: your data, your entitlements (who and what is allowed to see which fields), and your regulatory record. We split the system exactly along the line of accountability.

That produces three concrete rules. First, your writers' browsers only ever talk to Vercel, through the content portal they already use. There are no new tools, and no direct calls from a browser to your systems or to a model provider. Second, Vercel only ever talks to your API layer, over HTTPS, authenticated, and never to your database. Your API is the gate, and your API decides what leaves. Third, and this is the one I'd ask your Risk team to hold us to, this is enforced by configuration, not promised by policy. The Vercel project that runs the portal holds no database credentials of any kind. There is no connection string to leak and no way for a bug on our side to read a table. The only path to your data is through endpoints you own.

**[Technical depth]** In the prototype, that's literal. The managed Postgres database is attached only to the project that plays the part of your API layer, and the portal project's environment contains just three things: the API base URL, a bearer token for the API, and the model configuration. If you inspect the portal's environment, there's simply nothing there that can reach a database. In production, the same separation holds across clouds: the portal on Vercel, the API and data in your AWS account.

### Slide 5 · How it works: "One pre-check, four calls into your API"

Let me walk through one check end to end, because the sequence is where the guarantees come from. A writer opens a draft in the portal and clicks to check it. The request goes to a server-side function on Vercel, never from the browser to anything else, and that function orchestrates four calls into your API.

Call one is redaction, and it happens before the model is involved at all. The full draft goes to your API, which compares it against a restricted-terms registry that lives in your database: client names, embargoed figures, anything Compliance has listed. Matching terms are replaced with placeholders like "redacted client" before the text comes back. The important point is that the list of restricted names itself never leaves your cloud; only the cleaned text does. Calls two and three are made by the model, as tools. It asks your API for the Workfront request, to learn the channel and the audience, and your API strips restricted fields from that record before answering. Then it asks for the approved-language rules for that channel, read live from your rules library rather than copied anywhere. Call four happens after the model has answered: your API writes the audit record into your database, including which model ran, which provider served it, what it cost, and exactly what was withheld.

Underneath, model requests go through the Vercel AI Gateway, which prefers Amazon Bedrock as the provider and falls back automatically if it needs to. The model only ever sees redacted text, and the only way it can learn anything about your business is by calling tools that hit endpoints you control.

**[Technical depth]** On the Vercel side, the orchestration is a single server function using the AI SDK's `generateText` with two typed tools, `getRequestContext` and `getApprovedLanguage`, and a structured-output schema defined in zod. The model must return a verdict, a summary, and a list of flags, each with a rule ID, a severity, the exact offending excerpt and a drop-in rewrite. Structured output counts as a step in the AI SDK, so a typical check is three model steps: two tool calls and the final structured answer, capped at six steps to bound cost. Every call into your API carries a bearer token and a hard eight-second timeout, so a slow dependency fails the run cleanly rather than hanging. The function streams progress to the browser as newline-delimited JSON events, which is how the writer, and you in a moment, can watch each hop across the boundary as it happens.

### Slide 6 · What each team gets

I want every capability to earn its place against one of the needs you told us about, so let me go team by team.

For Marketing, the value is that writers fix problems before they submit, not after a reviewer bounces them. Each flag cites the specific rule it breaks, quotes the exact words, and offers a compliant rewrite that can be applied with one click, and missing disclosures are inserted word for word from your rules library. It all happens inside the portal your writers already use, so adoption is a button, not a new tool. That's delivered with Next.js and Vercel Functions for the experience, and the AI SDK for the tool-calling and typed output.

For Compliance, the value is that control stays with you. The rules are yours, stored in your database and read on every check. The definition of "restricted" is yours, so if Compliance adds a new client or an embargoed figure to the registry, it takes effect on the next check, with no software release and no ticket to us. And the record is yours: every check, including failed ones, is written by your API into your audit log.

For Technology and Risk, the value is resilience and AWS alignment. Bedrock is the preferred provider. If the primary model fails, the gateway falls back automatically to the next model in an ordered list, and that fallback is configuration rather than code. And there are no model API keys stored anywhere in the application, because the portal authenticates to the AI Gateway using short-lived identity tokens issued by the platform.

For Finance, the value is visibility: a measured cost on every single check, not an estimate, tagged with the Workfront request and joined to the campaign inside your own database. You can answer "what did AI cost for the Q1 Global Income campaign?" from your own system of record.

### Slide 7 · Why Vercel: "AWS stays your data plane. Vercel adds the AI and experience layer."

The obvious and entirely fair question from your technology team is: why not build this ourselves on Lambda and Bedrock? You could, and I want to be clear that AWS remains your data plane either way. This isn't about moving anything out of AWS. The question is who builds and maintains the layer above it, and what you get for free when that layer is Vercel.

Take model choice and failover. Built directly, every provider is its own integration with its own SDK, error handling and response format, and failover is logic your team writes, tests and maintains. Through the AI Gateway it's one interface to many models, and the fallback order is configuration: a list, not a code path. You'll watch it switch live in a few minutes. Take Bedrock and your AWS spend. Bedrock stays your preferred provider, and once you plug your own Bedrock credentials into the gateway, which is a feature called bring-your-own-key, the token usage bills to your AWS account at zero markup. Take cost attribution. Built directly, you'd write your own metering for every call. With the gateway, cost comes back on every request, along with tags you define, ready to join to campaigns. Take the agent plumbing: tool-calling loops, output parsing, validation and retries are a few lines with the AI SDK rather than a framework you hand-roll. Take the writer experience: your portal is already on Vercel, so the pre-check ships where your writers already work, rather than as a new front end you'd have to build, host and secure. And take secrets: there's no model API key to store or rotate, because authentication to the gateway uses platform-issued identity tokens.

I want to be precise about one thing, because it matters to your AWS commitment. In today's prototype, the Bedrock calls run on Vercel's own Bedrock credentials. Every Claude run we've done was served by Bedrock, but on our account. In the pilot, we plug in your Bedrock credentials so the usage lands on your AWS bill and counts against your commitment. You can also switch off the gateway's fallback to Vercel's keys entirely, so no request ever runs on anything but your account. There's a small per-request fee for that mode, twenty cents per thousand requests at list price.

**[Technical depth]** Concretely, the routing is expressed as gateway provider options on each request: a provider order of `bedrock` then `anthropic`, a list of fallback models, and two cost tags, the application name and the Workfront request ID. The gateway returns routing metadata on every response, including each model attempt, which provider served it, and whether the credential was ours or yours. That's how the prototype shows, and records, the truth about where each request went, rather than assuming it.

### Slide 8 · Built with your Risk team in the room

I want to be direct about what's proven today and what we'd harden together, because I'd rather you hear the gaps from me than find them in your security review.

Proven in the prototype: restricted fields and terms are removed inside your API before the model sees anything, and you'll see the exact text the model received. There are no database credentials on the Vercel side, and any unauthenticated call to your API is rejected. Every check is written to your audit log, including runs where the model failed, which are recorded with an error verdict, because a regulatory record that only captures successes isn't a record. The model proposes, but code decides: the verdict is recomputed from the severities of the flags, any flag that cites a rule not in your library is dropped, and if the model never loaded your rules the result fails closed. And automatic model fallback works, with Bedrock as the preferred provider.

Hardened in the pilot, with your team: the prototype uses a shared bearer token between the portal and your API, which is fine for a demo and not what we'd run in production. We'd replace it with short-lived identity tokens issued by Vercel and federated into your AWS IAM, so your API can verify cryptographically that a call came from this specific project and environment, with no long-lived secret to manage. That's our recommended direction, and we'd validate the trust-policy setup with your team in week one. We'd plug in your Bedrock credentials, as discussed. We'd add smarter redaction, entity detection that catches paraphrases like "a large Norwegian pension trust", running inside your cloud so the same custody principle holds. We'd lock the audit table to an insert-only database role and make the system fail closed if the record can't be written. And we'd add single sign-on, rate limits and spend budgets.

**[Technical depth]** A few implementation details your security team will ask about. The bearer token comparison is constant-time, so it can't be probed byte by byte through response timing. Redacted fields are removed from responses entirely rather than nulled, so downstream code can't distinguish "restricted" from "absent". Redaction reports what *category* was withheld, never the value. The audit record stores a SHA-256 hash of the original draft, proving exactly what was checked, alongside the redacted text the model saw, so restricted content is never copied into a second store. On the public prototype, draft length is capped at four thousand characters, and clients can only select models from a fixed allowlist. Every model on that list is flagged in the AI Gateway catalogue as zero data retention with no training on prompts.

### Slide 9 · What you're about to see

Here's what the demo will show, and I've mapped each part to one of your non-negotiables so you can tick them off as we go. First, a draft goes in and rule-cited results come out, and you'll watch the request cross into your API in real time. That's for Marketing: fast, useful feedback. Second, a draft promising guaranteed returns fails, gets fixed in a couple of clicks, and passes. Also for Marketing: fix before you submit. Third, a draft that names a confidential client, where I'll show you exactly what the model received. That's for Compliance, and it's the moment I'd ask you to watch most closely. Fourth, your side of the boundary: the audit feed, spend by campaign, and a blocked unauthenticated call. That's for Compliance and Finance. And fifth, I'll switch models and then deliberately take the primary model down, which is for Technology and Risk.

---

## Part 2 · See it

### Slide 10 · Live demo

*Switch to the browser. Read each paragraph as you do the matching step. BRIEFING.md has the exact clicks.*

**Opening.** What you're looking at is a working prototype on public URLs. There are two views. The portal is your writer's view, hosted on Vercel. The console is your view: a page served from inside your boundary that shows the same activity from Northbridge's side. Across the top of the portal are four example drafts, each tied to a Workfront request with a channel and an audience. On the right is what we call the live boundary trace: the blue lane is Vercel, the orange lane is your cloud, and the dotted line between them is your boundary. Every time something crosses that line, you'll see it.

**Step 1: a clean email.** I'll start with a quarterly investor email that should pass. As it runs, watch the trace. The first hop is orange: the draft has gone to your API for redaction, and your API reports nothing restricted. Now the model loop starts on the Vercel side, and the model calls its first tool, which crosses into your API to fetch the Workfront request: email channel, retail audience. Then its second tool loads the approved-language rules for email, seven rules: the six that apply to every channel plus one email-specific one. Then your API writes the record. The verdict is a pass, with no flags. The point to take away is that the model didn't guess at your rules. It fetched them from your library, through an endpoint you control, and returned a typed result that your systems can check.

**Step 2: fail, fix, pass.** Now a LinkedIn post that promises "guaranteed returns of 7% a year" and calls the fund "a risk-free way to put your cash to work". This fails, with several high-severity flags. Each flag tells you which of your rules it breaks, such as the no-guarantees rule, quotes the exact words, and offers a compliant rewrite that drops in place, like "aims to deliver returns of 7% a year, although this is not guaranteed". If I click a flag, the draft scrolls to that phrase and highlights it. The required disclosures that are missing, the capital-at-risk warning and the link to full disclosures, are offered word for word from your library. I'll apply all the fixes and re-run, and it passes. That's the experience change for your writers: not a red light from a reviewer three days later, but a rewrite in seconds, before they submit.

**Step 3: the confidential client.** This is the one that matters most to Compliance. It's an institutional newsletter announcing a mandate win, and it names a confidential client, Halvorsen Pension Trust, and quotes an embargoed 11.2% return. Watch the very first hop. Before anything left your cloud, your API replaced two categories of restricted content: a client name and an unreleased figure. Now watch the tool call for the Workfront request: your API stripped two more fields from that record, the client name and the unreleased performance, before answering. That's a different mechanism, field-level rather than text-level, enforcing the same rule. Now I'll switch to the "model's view": this is exactly, character for character, the text the model received. The client and the figure are black bars. The model never saw them, and couldn't have. And yet it still flags a confidentiality breach, because it can see that a client was referenced without consent, without ever knowing who. Notice also that it won't offer a one-click fix on those flags. The model never saw the original wording, so it can't safely rewrite it. A human makes that edit. That's the behaviour you want.

**[Technical depth] on step 3.** Two redaction mechanisms are at work, and both are driven by data in your database rather than code. Term-level redaction matches restricted terms, longest first and case-insensitively, so "Halvorsen Pension Trust" is caught before the shorter "Halvorsen". It reports only the category and the count. Field-level redaction reads a registry of restricted columns and removes those keys from any record before it's serialised. Both run in your API, so the restricted list itself never crosses the boundary.

**Step 4: your side.** Now let's switch to your console. The checks I just ran are at the top of the activity feed, each with its verdict, the model that served it, the provider (Amazon Bedrock), how many items were withheld, and what it cost. This page refreshes every few seconds. Next to it is the restricted-data registry your Compliance team would own, and notice that even this page shows only the field names and the count of restricted terms, never the values. Finally, from my browser, with no token, I'll try to write a fake record into your audit log. It's rejected with a 401. The boundary held, and you'll see the same for the other endpoints.

**Step 5: choice, failover and cost.** Back in the portal, I'll run the guarantees draft again on Claude Sonnet and scroll to the governance panel. It tells us the model was served by Amazon Bedrock, that this check cost about two and a half cents, the token counts, how long each hop took, and the audit record number, which matches the row you just saw in your console. Now I'll switch to Claude Haiku and run the same draft. There's no code change; it's a different model string on the request. On this draft we get the same flags at about a twelfth of the cost. Now I'll switch back to Sonnet and turn on "simulate primary outage", which makes the primary model unreachable. Look at the routing panel: the gateway tried Sonnet, the attempt failed, and it fell through automatically to the next model on the list, Haiku, still on Bedrock. Your content pipeline didn't stop, and the record captures both attempts. Finally, back in your console, here's AI spend by campaign, computed in your own database by joining each check's cost to its Workfront campaign.

**[Technical depth] on step 5.** Two details matter here. First, after a fallback, the model ID the SDK reports still echoes what was *requested*, so we read the model that actually served the request from the gateway's routing metadata. Otherwise the audit record would be wrong. Second, a check is three model calls, so the cost shown is the sum of the gateway-reported cost across every step: inference plus a tiny reporting fee for the tags. The outage is simulated by requesting a model identifier that can't resolve, which is a model-level failure. A real provider outage is also covered by provider failover within the same model.

---

## Part 3 · How we get there

### Slide 11 · What you just saw

Let's go back to what you told us at the start and check it against what you've just seen. You said restricted data can't reach a model: you saw the black bars in the model's view and the fields your API withheld. You said Vercel must not touch your database: you saw that the platform holds no credentials, and that an unauthenticated call is rejected outright. You said every check must be on your record: the audit number in the portal appeared live in your console, with the model, the provider, the cost and what was withheld. You said no single-model dependency: you saw three models available from a dropdown, and an outage fall back automatically. You said cost must be visible by campaign: you saw cost per check and spend by campaign, computed in your database. And Marketing wanted writers to move faster: you saw a draft go from fail to pass in two clicks, before it ever reached a reviewer.

I'd also ask: is there anything on your list we haven't shown you? If there is, I'd like to make it an explicit success criterion for the pilot rather than leave it as an open question.

### Slide 12 · The economics: "Let's put your numbers in"

I deliberately haven't shown you an ROI number until now, because any number I brought would be a guess about your business. So let's build it together. These inputs are placeholders. Let's replace them with yours: how many drafts go to review each month, what share come back for the predictable issues we've talked about, how many hours a send-back costs once you add the writer's rework and the reviewer's second pass, and a fair loaded hourly cost.

The calculator works like this. Your monthly drafts, times the share sent back for predictable issues, times the share the pre-check catches first, gives the send-backs avoided. Multiply by the hours each one costs and you get hours returned to your teams, and multiply by the hourly cost and you get a monthly value. On the other side is the AI cost: drafts, times the number of pre-checks per draft (writers will often check, fix and check again), times the cost per check. With the example inputs on screen (four hundred drafts, thirty percent sent back, sixty percent of those caught first, three hours at eighty-five dollars), that's seventy-two send-backs avoided, two hundred and sixteen hours back and about eighteen thousand dollars of value a month, against about twenty dollars of AI cost.

I want to be clear about which numbers are evidence and which are assumptions. The AI cost per check is the one input that's measured, not estimated: across our production runs, about two and a half cents on Claude Sonnet and about two-tenths of a cent on Haiku, as reported by the AI Gateway's own cost metadata. The "share caught first" figure is the assumption that matters most, and I won't claim it. That's precisely what the pilot is designed to measure, against your reviewers' real decisions. Two more things worth knowing. Cheaper isn't automatically faster: Haiku cost about twelve times less but wasn't quicker in our runs, because it writes longer answers. And price per token doesn't predict cost per task: when we ran Gemini Flash on the same draft, it cost about twice as much as Sonnet. That's exactly why we measure cost on every run instead of estimating it. Platform pricing and implementation effort aren't in this calculator; they're covered in the commercial proposal.

### Slide 13 · The proposal: "A 4-week pilot: one team, one channel, zero risk to your control"

Here's what we propose. A four-week pilot, scoped deliberately small: one channel (we'd suggest investor email), and one writing team. Critically, it runs in shadow mode, alongside your formal review rather than instead of it. Writers can use the pre-check, reviewers carry on exactly as today, and we compare the two. Nothing in your control process changes, which means the pilot itself carries no compliance risk. Technically, the pilot is where we move from prototype to your real environment: we stand up the four-endpoint API in your AWS account in front of your systems, replace the shared token with identity federated into your IAM, connect your own Bedrock credentials, and put single sign-on in front of the portal.

We'd agree the success criteria with you up front, so the decision at the end is evidence-based rather than a matter of opinion. We'd measure the share of reviewer send-backs that the pre-check flagged first, which is the real version of the calculator's key assumption. We'd measure the false-flag rate, because a tool that cries wolf won't be adopted, and we'd want your writers to tell us what they'll tolerate. We'd measure time from first draft to approval, the measured AI cost per approved piece, and an audited confirmation that zero restricted values appeared in model inputs. That last one is checkable from the audit log, because every record stores exactly what the model saw.

On who brings what: from Northbridge, a pilot team, an owner for the API in AWS, an owner for the compliance rules, and three to six months of past review outcomes so we can measure against reality from day one. From Vercel: solution engineering, the portal and AI layer, the AI Gateway configuration, and a weekly readout of results.

### Slide 14 · Next steps: "A mutual plan to a decision in four weeks"

This is the plan to get from today to a decision in four weeks, and it's mutual, so there are owners on both sides. This week, on your side, we'd ask you to confirm the pilot channel and team and nominate the API and Compliance owners. On our side, we'll send you the API contract (four endpoints, fully specified) and the security architecture, so your Risk team can start reviewing before we meet again. In week one, we hold the security review with your Risk team, agree the success criteria and capture the baseline, and in parallel stand up the API in your AWS and configure the IAM federation and Bedrock credentials. In weeks two and three, the pilot team works in shadow mode, and we review results with you weekly: what it caught, what it flagged wrongly, and what it cost. In week four, we review the results against the criteria we agreed and make a go or no-go decision on rolling out across channels.

The reason this plan is short is that the hard architectural questions are already answered, and you've just seen them answered live. What the pilot proves is how it performs on your content, with your reviewers, in your environment.

### Slide 15 · The ask: "Let's run a 4-week pilot on one channel, in shadow mode, against your AWS"

So, our ask: a four-week pilot, on one channel, in shadow mode, against your AWS. Let me summarise what that means for you. What you get: faster approvals, because writers fix the predictable issues before they submit; consistent rule checks across every writer and channel; a measured cost for every piece of content, by campaign; and access to the best available models through Bedrock, with automatic failover. What you keep: your data, your entitlements, your restricted-data registry, your regulatory record, and your AWS spend. Nothing moves, and the platform can't reach your database even if it wanted to. What you risk: nothing in your control process, because the pilot runs alongside formal review, not instead of it.

*Then ask the closing question from BRIEFING.md ("What would you need to see to say yes to starting this week?") and stop talking until someone answers.*

---

## Facts behind the script (for your confidence)

| Claim | Source |
|---|---|
| ~$0.025/check Sonnet, ~$0.002 Haiku | Averages of gateway-reported cost across production runs stored in `audit_log` |
| Gemini Flash ~$0.049 on the same draft | Single production run, served via Google Vertex |
| Every Claude run served by Bedrock | Gateway routing metadata (`finalProvider: bedrock`), on Vercel's Bedrock credentials |
| Haiku not faster | Average end-to-end 11.9 s (Haiku) vs 10.1 s (Sonnet) |
| Boundary adds ~2–6% | API hops ~0.2–0.6 s per run vs 5–15 s total |
| BYOK zero markup; $0.20 per 1,000 requests with fallback off | Vercel AI Gateway BYOK documentation |
| Models flagged ZDR / no-training | AI Gateway model catalogue, checked when the prototype was built |
| OIDC → IAM federation | Recommended direction, **not tested** in the prototype; say so if asked |
