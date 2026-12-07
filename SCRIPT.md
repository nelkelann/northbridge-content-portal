# Read-aloud script: story.html, slide by slide

A paragraph script for presenting **https://northbridge-portal-three.vercel.app/story.html**, covering both the business case and the technical detail. Stage directions (clicks, questions for the room, timings) are in [BRIEFING.md](BRIEFING.md).

**How to use it**

- Read each slide's paragraphs in order. Two kinds of paragraph are optional:
  - **[Technical depth]**: how it works, for CTOs, architects and security.
  - **[Design rationale]**: why we built it this way, what we rejected, what it costs, and what changes in production.
- For a business-only room, skip both. For a technical or Risk-heavy room, read both.
- *Italic lines* are stage cues. Don't read them aloud.
- Read in full: about **45 minutes**. Without [Design rationale]: about **30 minutes**. Without either: about **20 minutes**. For a mixed room, read the [Design rationale] paragraphs on slides 4, 5, 8 and 12 only.
- Every number was measured on the deployed prototype. If the build changes, re-check them.

---

## Part 1 · Why

### Slide 1 · Title: "Catch compliance issues before they reach review, without a single restricted value leaving your AWS"

Thank you for your time. Everything in the next half hour is evidence for one promise: Northbridge can put AI in front of its compliance process, catching predictable problems before a draft reaches formal review, without a single restricted value leaving your AWS. That second half isn't a caveat. It's the principle the solution is built on. For a regulated asset manager, the question was never "can AI read a draft?" It was "can AI read a draft without creating a data, audit or concentration risk we'd have to explain to our regulator?"

There are three parts. First, I'll play back what we heard from your teams, what the current process costs you, our approach, and why Vercel is the right layer. Second, a working prototype, live on public URLs: you'll see a draft go through, your restricted data withheld, and your side of the boundary. Third, the economics in your own numbers, and a low-risk way to prove this in your environment. At the end I'll ask you for one thing, a four-week pilot, so judge everything you see against that.

*Before moving on:* the prototype uses fictional Northbridge clients, figures and rules. Platform pricing is in the commercial proposal.

### Slide 2 · What we heard from you

Before I show you anything, I want to check we've understood you, because if the problem is wrong, nothing after this matters. We heard four voices, each with a non-negotiable.

Marketing told us writers wait days for review, and most send-backs are for the same few mistakes: not one big failure, but a constant tax of rework. Compliance told us two things that are one principle: client names and embargoed performance must never be sent to a model, and every check must be on your record, not in a vendor's logs. Technology and Risk told us your data and identity stay in AWS, Bedrock is your preferred route to models, and you won't accept a single-model dependency, because one provider's bad day shouldn't stop your content pipeline. Finance told us that if AI goes into production, you need its cost per piece of content, by campaign.

Only one of those four is about the AI. The other three are about custody, control and accountability. So the hard part isn't choosing a model. It's designing a system where the model is the least privileged participant. *Pause and confirm with the room. See BRIEFING.md for the questions.*

### Slide 3 · The cost of standing still

Here's the loop as we understand it. A writer drafts against a Workfront request and submits it. It waits in the compliance queue. Many drafts come back for predictable reasons: "guaranteed returns", "risk-free", "the best fund in Europe", a missing capital-at-risk warning, a missing past-performance disclaimer, or an institutional client named without consent. The writer rewrites, resubmits and waits again. Each loop takes days, and campaign dates slip.

That costs you in four ways. Speed: days per round trip on issues software could flag in seconds. Expert time: every hour a reviewer spends catching a missing risk warning is an hour not spent on the judgement calls that need a human. Consistency: when different people apply the same rule across channels, you get variation, and variation is itself a compliance risk. And strategy: your AI plans have rightly been held back by data and audit concerns, which costs you efficiency and pushes teams toward unsanctioned tools because no sanctioned path exists.

I'm not putting numbers on this slide, because they'd be our guesses about your business. After the demo, we'll put your volumes and rates into a calculator together.

### Slide 4 · Our approach: "Vercel runs the AI experience. You keep custody."

The idea fits on one line. Vercel runs the parts that change fast: the writer-facing portal, the orchestration of each check, and the AI layer, including which model is used and how requests are routed. Northbridge keeps the parts it's accountable for: your data, your entitlements (who and what may see which fields), and your regulatory record. We split the system along the line of accountability.

That gives three rules. Your writers' browsers only talk to Vercel, through the portal they already use: no new tools, and no direct calls from a browser to your systems or a model provider. Vercel only talks to your API, over authenticated HTTPS, never to your database. Your API is the gate, and it decides what leaves. And, the one I'd ask your Risk team to hold us to, this is enforced by configuration, not promised by policy. The Vercel project running the portal holds no database credentials. There's no connection string to leak and no way for a bug on our side to read a table. The only path to your data is through endpoints you own.

**[Technical depth]** In the prototype that's literal. The Postgres database is attached only to the project playing your API layer. The portal's environment holds three things: the API URL, a bearer token for the API, and the model configuration, and its code doesn't include a database driver. In production the same separation holds across clouds: the portal on Vercel, the API and data in your AWS account.

**[Design rationale] Why an API in the middle, and what it costs.** The simplest build would let the portal query your database directly: fewer moving parts, one less service, slightly faster. We rejected it because the decisions about what may leave, entitlements and redaction, must run where the data lives, under your control. The cost is extra network hops on every check and a second service to run. We measured the hops: tool calls into the API took 35 to 160 milliseconds and redaction up to about 600, so the boundary is about 2 to 6 percent of a check, and the model is the rest. We also chose a plain four-endpoint HTTP contract as the seam, because it survives change. Moving from this prototype to your real AWS API is a change of address and authentication, not a redesign.

**[Design rationale] How strong "enforced" is, today versus production.** In the prototype, both projects sit in one Vercel team, so an administrator could copy the database password into the portal by hand. Today's guarantee is that the portal is never given the keys. In production, the API and database live in your AWS account, the database sits in a private subnet with no public address, and Vercel never holds the credentials. Then it's enforced by ownership and network design: nobody on our side has the keys, so nobody can hand them over. We built the stand-in API on Vercel so you could click a real boundary today, with separate projects, separate secrets and token checks, rather than look at a diagram. The trade-off is that it doesn't yet exercise cross-cloud networking and IAM. That's week one of the pilot.

### Slide 5 · How it works: "One pre-check, four calls into your API"

The sequence is where the guarantees come from, so here's one check end to end. A writer clicks to check a draft. The request goes to a server-side function on Vercel, never from the browser to anything else, and that function makes four calls into your API.

Call one is redaction, before the model is involved. The draft goes to your API, which compares it against a restricted-terms registry in your database (client names, embargoed figures, anything Compliance lists) and replaces matches with placeholders like "redacted client". The restricted list never leaves your cloud; only the cleaned text does. Calls two and three are made by the model, as tools. It asks your API for the Workfront request, to learn the channel and audience, and your API strips restricted fields before answering. Then it asks for that channel's approved-language rules, read live from your library, never copied. Call four comes after the model answers: your API writes the audit record, including which model ran, which provider served it, what it cost and what was withheld.

Model requests go through the Vercel AI Gateway, which prefers Amazon Bedrock and falls back automatically. The model only sees redacted text, and it can only learn about your business by calling tools that hit endpoints you control.

**[Technical depth]** The orchestration is one server function using the AI SDK's `generateText` with two typed tools, `getRequestContext` and `getApprovedLanguage`, and a zod schema for structured output. The model must return a verdict, a summary and a list of flags, each with a rule ID, a severity, the exact excerpt and a drop-in rewrite. Structured output counts as a step, so a typical check is three model steps (two tool calls and the answer), capped at six to bound cost. Every call into your API carries a bearer token and an eight-second timeout, so a slow dependency fails the run cleanly instead of hanging. The function streams progress to the browser as newline-delimited JSON events, which is how you'll watch each hop in a moment.

**[Design rationale] Why redaction happens at the source.** We considered three places. Redacting in the portal means shipping your restricted client list to Vercel, which is the leak we're preventing. Telling the model not to repeat names still *shows* it the data, and an instruction isn't a control. Only redacting inside your API guarantees the model never receives it, so that's what we built. It costs an extra round trip before the model starts. More importantly, today's redaction is literal: it matches registry terms regardless of capitalisation, so it would miss a paraphrase like "our new Norwegian pension client". That's the biggest functional gap, and the production answer is entity detection inside your cloud, keeping the same custody principle. Restrictions are data, not code: rows in a registry table, so Compliance can add a client or figure without a software release. Restricted fields are removed outright rather than blanked, so nothing downstream can tell "restricted" from "absent", and redactions are reported by category, never by value.

**[Design rationale] Why the model calls tools, and what that costs.** The alternative is simpler: fetch the Workfront request and rules ourselves, put them in one prompt, and make one model call. For this exact flow that would be cheaper and faster. Today a check is three model calls and about seven thousand input tokens, because each tool step re-sends the conversation. Fetching everything up front would likely cut that roughly in half (an estimate, not measured). We chose tools for two reasons. They extend cleanly: "check the fund factsheet" or "look up prior approvals" is a new tool, not new orchestration. And tools are the *only* path from the model to your data, a natural auditable choke point. In production we'd go hybrid: fetch the context every check needs up front, keep tools for lookups the model chooses to make, and cache the rules library.

**[Design rationale] Why structured output and progress streaming.** The model returns a typed object, not prose, because the interface, the code checks after the model, and your audit record all depend on that shape. One-click fixes are only safe because each flag carries an exact excerpt and a drop-in rewrite. The cost is one extra model step and less nuance. And instead of streaming the model's words, we stream the *pipeline*: which hop is running and how long it took. A writer needs progress and a verdict, not a typing animation. The trade-off is that flags appear together at the end, five to fifteen seconds in.

### Slide 6 · What each team gets

Every capability should earn its place against a need you told us about, so team by team:

For Marketing, writers fix problems before they submit, not after a reviewer bounces them. Each flag cites the rule, quotes the exact words and offers a one-click compliant rewrite, and missing disclosures are inserted word for word from your rules library. It happens inside the portal writers already use, so adoption is a button, not a new tool. That's built with Next.js and Vercel Functions for the experience, and the AI SDK for tool calling and typed output.

For Compliance, control stays with you. The rules are yours, stored in your database and read on every check. The definition of "restricted" is yours: add a client or embargoed figure to the registry and it applies on the next check, with no release and no ticket to us. And the record is yours: every check, failures included, is written by your API to your audit log.

For Technology and Risk, you get resilience and AWS alignment. Bedrock is the preferred provider. If the primary model fails, the gateway falls back to the next model in an ordered list, as configuration, not code. And no model API keys are stored in the application, because the portal authenticates to the AI Gateway with short-lived identity tokens issued by the platform.

For Finance, you get visibility: a measured cost on every check, tagged with the Workfront request and joined to the campaign in your own database. You can answer "what did AI cost for the Q1 Global Income campaign?" from your own system of record.

### Slide 7 · Why Vercel: "AWS stays your data plane. Vercel adds the AI and experience layer."

Your technology team will fairly ask: why not build this ourselves on Lambda and Bedrock? You could, and AWS remains your data plane either way. Nothing moves out of AWS. The question is who builds and maintains the layer above it, and what you get when that layer is Vercel.

Model choice and failover: built directly, every provider is its own integration with its own SDK, error handling and response format, and failover is logic your team writes and maintains. Through the AI Gateway, it's one interface to many models, and fallback order is configuration: a list, not a code path. You'll see it switch live. Bedrock and your AWS spend: Bedrock stays your preferred provider, and once you add your own Bedrock credentials to the gateway (a feature called bring-your-own-key), token usage bills to your AWS account at zero markup. Cost attribution: built directly, you'd write your own metering. With the gateway, cost comes back on every request, with tags you define, ready to join to campaigns. Agent plumbing: tool-calling loops, output parsing, validation and retries take a few lines with the AI SDK instead of a hand-rolled framework. Writer experience: your portal is already on Vercel, so the pre-check ships where writers work, not as a new front end to build, host and secure. Secrets: there's no model API key to store or rotate, because the gateway uses platform-issued identity tokens.

One precise point, because it affects your AWS commitment. In today's prototype, Bedrock calls run on Vercel's Bedrock credentials. Every Claude run was served by Bedrock, but on our account. In the pilot we plug in your credentials, so usage lands on your AWS bill and counts toward your commitment. You can also switch off the gateway's fallback to Vercel's keys, so no request ever runs outside your account, for a fee of twenty cents per thousand requests at list price.

**[Technical depth]** Routing is expressed as gateway options on each request: a provider order of `bedrock` then `anthropic`, a list of fallback models, and two cost tags, the application name and the Workfront request ID. The gateway returns routing metadata on every response: each model attempt, the provider that served it, and whether the credential was ours or yours. That's how the prototype shows and records where each request actually went, rather than assuming it.

**[Design rationale] Bedrock first, not Bedrock only, and who decides.** We set Bedrock as the *preferred* provider, not the *only* one. That's a real choice, and you should make it with open eyes. With Bedrock preferred, if Bedrock is degraded the gateway serves the same Claude model from Anthropic directly, and your pipeline keeps running. If your policy requires inference on AWS, the gateway supports a hard "only Bedrock" filter, but provider failover is then disabled: a Bedrock problem fails the request unless it can fall back to another model Bedrock serves. In testing, that filter blocked a fallback to a model Bedrock doesn't offer, so the fallback list would need to be Bedrock-only. Placement versus resilience is your call, and either way it's one line of configuration. The same applies to your credentials: with "fallback to Vercel keys" on, availability is maximised but some failed-over requests may run on our keys. With it off, every request stays on your account, for the per-request fee.

**[Design rationale] Why a fixed model list, and no stored AI key.** The portal is a shared service, so clients can't send any model name they like. They choose from a short allowlist, and every model on it is flagged in the AI Gateway catalogue as zero data retention with no training on prompts. We rejected the free-tier models, which were flagged as neither. The gateway authenticates with short-lived identity tokens the platform issues to the function, so there's no AI key to leak or rotate. The only cost is refreshing a local token during development, which doesn't affect you.

**[Design rationale] Why cost is joined to campaign in your database.** Every gateway call is tagged with the Workfront request, so spend is queryable in the gateway's reporting. We didn't tag the campaign, because it isn't known until the model's first tool call returns, after the request is in flight. So we join cost to campaign in your database, using the request ID on the audit record. That's the better design anyway: Finance gets attribution from your system of record, without a Vercel login. One related detail: after a fallback, the SDK still reports the *requested* model, so we read the model that actually served the request from the gateway's routing record. Otherwise your audit log would be wrong exactly when it matters most.

### Slide 8 · Built with your Risk team in the room

I'd rather you hear the gaps from me than find them in your security review, so here's what's proven and what we'd harden together.

Proven in the prototype: restricted fields and terms are removed inside your API before the model sees anything, and you'll see the exact text the model received. The Vercel side holds no database credentials, and unauthenticated calls to your API are rejected. Every check is written to your audit log, including failed runs, recorded with an error verdict, because a record that only captures successes isn't a record. The model proposes, but code decides: the verdict is recomputed from the flags' severities, flags citing a rule not in your library are dropped, and if the model never loaded your rules, the result fails closed. And automatic model fallback works, with Bedrock preferred.

Hardened in the pilot, with your team: the prototype's shared bearer token between portal and API is fine for a demo, not for production. We'd replace it with short-lived identity tokens issued by Vercel and federated into your AWS IAM, so your API can verify cryptographically that a call came from this project and environment, with no long-lived secret. That's our recommended direction, and we'd validate the trust-policy setup with your team in week one. We'd plug in your Bedrock credentials. We'd add entity detection that catches paraphrases like "a large Norwegian pension trust", running in your cloud. We'd lock the audit table to an insert-only database role and fail closed if the record can't be written. And we'd add single sign-on, rate limits and spend budgets.

**[Technical depth]** Details your security team will ask about. The bearer token comparison is constant-time, so it can't be probed byte by byte through response timing. Redacted fields are removed from responses rather than nulled. Redaction reports the *category* withheld, never the value. The audit record stores a SHA-256 hash of the original draft alongside the redacted text the model saw. On the public prototype, drafts are capped at four thousand characters and models come from the fixed allowlist.

**[Design rationale] The model proposes, code decides, and what that can't catch.** We don't trust the model's own verdict. Code checks every result: unknown rule IDs are dropped, the verdict is recomputed so it can't contradict its own flags, and a check that never loaded your rules fails closed. Every correction is shown and recorded. The limit: these checks catch *inconsistency*, not *omission*. If the model misses a violation, no code check will notice. That's why this is a pre-check in front of formal review, not a replacement, and why the pilot builds an evaluation set to measure the miss rate against your reviewers' decisions.

**[Design rationale] How the audit record is designed, and two gaps we'd close.** The record stores a fingerprint of the original draft, proving what was checked, plus the redacted text the model saw, not the full original. That avoids a second copy of restricted content in another table. The consequence is that you can't reconstruct the original from the log; it lives with the writer and in Workfront. Two gaps to close in the pilot. Today the log is append-only only because the API offers no edit or delete; the database doesn't enforce it, and in production an insert-only role should. And today, if the audit write fails, the writer still sees the result with a red warning, a demo choice for visibility. In production it should fail closed: no record, no result.

**[Design rationale] Exposure, abuse and network posture.** For the demo, the portal is open with no login, because the brief required anyone to try it in a minute. That means anyone could spend AI credit, so we bounded it: four-thousand-character drafts, the fixed model list, and a gateway spend budget. Rate limiting is the missing piece. In the pilot, the portal sits behind your single sign-on with firewall rate limits, and the console showing your side goes behind SSO too. On the network, Vercel documents three tiers of connectivity to your AWS: static egress IPs (Pro and Enterprise) so you can allowlist our traffic; AWS PrivateLink, an Advanced Networking option, for private access to AWS-hosted services; and Secure Compute (Enterprise), a dedicated private network with VPC peering. The strongest isolation options are Enterprise features, which belongs in the commercial conversation.

**[Design rationale] What does leave your AWS.** The headline is exact: restricted values never leave your AWS, because they're removed before anything crosses the boundary. But "nothing leaves" would be untrue. The redacted draft does pass through Vercel's function and AI Gateway to the model provider. Unpublished marketing copy can be sensitive before release, so we treat it that way: we only route to zero-retention, no-training models; with your Bedrock credentials, inference runs on your AWS account; and the gateway's regional inference options would be set to your data-residency policy in the pilot.

### Slide 9 · What you're about to see

Each part of the demo maps to one of your non-negotiables, so you can tick them off. First, a draft goes in and rule-cited results come out, and you'll watch the request cross into your API live. That's for Marketing. Second, a draft promising guaranteed returns fails, gets fixed in a couple of clicks, and passes. Also for Marketing. Third, a draft naming a confidential client, and exactly what the model received. That's for Compliance, and it's the moment to watch most closely. Fourth, your side of the boundary: the audit feed, spend by campaign, and a blocked unauthenticated call. For Compliance and Finance. Fifth, switching models and then taking the primary model down, for Technology and Risk.

---

## Part 2 · See it

### Slide 10 · Live demo

*Switch to the browser. Read each paragraph during the matching step. BRIEFING.md has the clicks.*

**Opening.** This is a working prototype on public URLs, with two views. The portal is your writer's view, hosted on Vercel. The console is your view: a page served from inside your boundary showing the same activity from Northbridge's side. Across the top of the portal are four example drafts, each tied to a Workfront request with a channel and audience. On the right is the live boundary trace: the blue lane is Vercel, the orange lane is your cloud, and the dotted line is your boundary. Every crossing shows up there.

**Step 1: a clean email.** A quarterly investor email that should pass. Watch the trace. The first hop is orange: the draft has gone to your API for redaction, and nothing is restricted. Now the model loop starts on the Vercel side, and the first tool crosses into your API to fetch the Workfront request: email channel, retail audience. The second tool loads the seven email rules: six that apply to every channel and one specific to email. Then your API writes the record. The verdict is a pass, with no flags. The model didn't guess your rules. It fetched them from your library, through an endpoint you control, and returned a typed result your systems can check.

**Step 2: fail, fix, pass.** A LinkedIn post promising "guaranteed returns of 7% a year" and calling the fund "a risk-free way to put your cash to work". It fails, with several high-severity flags. Each one names the rule it breaks, such as no-guarantees, quotes the exact words, and offers a drop-in compliant rewrite like "aims to deliver returns of 7% a year, although this is not guaranteed". Clicking a flag scrolls the draft to that phrase. The missing disclosures, the capital-at-risk warning and the link to full disclosures, are offered word for word from your library. I'll apply all the fixes and re-run, and it passes. For your writers, that replaces a red light three days later with a rewrite in seconds, before they submit.

**Step 3: the confidential client.** This matters most to Compliance. An institutional newsletter announcing a mandate win names a confidential client, Halvorsen Pension Trust, and quotes an embargoed 11.2% return. Watch the first hop: before anything left your cloud, your API replaced two categories, a client name and an unreleased figure. Now the Workfront tool call: your API stripped two more fields from that record, the client name and the unreleased performance, before answering. A different mechanism, field-level rather than text-level, enforcing the same rule. Now the "model's view": this is the exact text the model received. The client and the figure are black bars. The model never saw them. Yet it still flags a confidentiality breach, because it can see a client was referenced without consent, without knowing who. And it offers no one-click fix on those flags. The model never saw the original wording, so it can't safely rewrite it. A human makes that edit, which is the behaviour you want.

**[Technical depth] on step 3.** Two redaction mechanisms are at work, both driven by data in your database. Term-level redaction matches restricted terms longest first, regardless of capitalisation, so "Halvorsen Pension Trust" is caught before "Halvorsen", and reports only category and count. Field-level redaction reads a registry of restricted columns and removes those keys from any record before it's serialised. Both run in your API, so the restricted list never crosses the boundary.

**Step 4: your side.** Now your console. The checks I just ran are at the top of the activity feed: verdict, model, provider (Amazon Bedrock), items withheld and cost. It refreshes every few seconds. Beside it is the restricted-data registry your Compliance team would own, showing field names and the count of restricted terms, never the values. Finally, from my browser with no token, I'll try to write a fake record into your audit log. Rejected with a 401. The boundary held, and the other endpoints behave the same way.

**Step 5: choice, failover and cost.** Back in the portal, I'll run the guarantees draft again on Claude Sonnet and open the governance panel. It shows the model was served by Amazon Bedrock, the check cost about two and a half cents, the token counts, each hop's timing, and the audit record number matching the row in your console. Now I'll switch to Claude Haiku and run the same draft. No code change, just a different model string. On this draft, the same flags at about a twelfth of the cost. Now back to Sonnet with "simulate primary outage" on, which makes the primary model unreachable. The routing panel shows the gateway tried Sonnet, the attempt failed, and it fell through to the next model, Haiku, still on Bedrock. Your pipeline didn't stop, and the record captures both attempts. Finally, back in your console, here's AI spend by campaign, computed in your database by joining each check's cost to its Workfront campaign.

**[Technical depth] on step 5.** After a fallback, the SDK still echoes the *requested* model ID, so we read the serving model from the gateway's routing metadata. Otherwise the audit record would be wrong. A check is three model calls, so the cost shown is the sum of the gateway-reported cost across all steps: inference plus a small reporting fee for the tags.

**[Design rationale] Choices you'll have noticed in the demo.** Flags quote the *shortest* phrase that identifies the problem, with a drop-in rewrite. That makes one-click fixes safe, but one draft can produce several flags under the same rule. In production we'd group them by rule and keep per-phrase fixes. The model runs at its most deterministic setting but isn't perfectly repeatable: a re-run once caught "leading" as an unsubstantiated claim the first pass missed. That's another reason code checks every result and the pilot measures stability. One-click fixes are disabled on flags touching redacted content, because the model never saw those words. The outage was simulated by requesting a model that can't be reached, a model-level failure; a real provider outage is covered by the gateway moving the same model to another provider. And we stream the boundary trace live because showing writers exactly what crossed into your systems builds the trust that drives adoption.

---

## Part 3 · How we get there

### Slide 11 · What you just saw

Back to what you told us. You said restricted data can't reach a model: you saw the black bars in the model's view and the fields your API withheld. You said Vercel must not touch your database: the platform holds no credentials, and an unauthenticated call was rejected. You said every check must be on your record: the audit number in the portal appeared in your console, with model, provider, cost and what was withheld. You said no single-model dependency: three models from a dropdown, and an automatic fallback during an outage. You said cost must be visible by campaign: cost per check and spend by campaign, computed in your database. And Marketing wanted writers to move faster: a draft went from fail to pass in two clicks, before reaching a reviewer.

Is there anything on your list we haven't shown? If so, let's make it an explicit success criterion for the pilot.

### Slide 12 · The economics: "Let's put your numbers in"

I haven't shown an ROI number until now, because any number I brought would be a guess about your business. So let's build it together. These inputs are placeholders. Replace them with yours: drafts going to review each month, the share sent back for predictable issues, the hours a send-back costs once you add the writer's rework and the reviewer's second pass, and a loaded hourly cost.

The calculator works like this. Monthly drafts, times the share sent back, times the share the pre-check catches first, gives send-backs avoided. Times hours per send-back gives hours returned, and times hourly cost gives monthly value. On the other side, AI cost is drafts, times pre-checks per draft (writers often check, fix and check again), times cost per check. With the example inputs (400 drafts, 30 percent sent back, 60 percent caught first, three hours at $85), that's 72 send-backs avoided, 216 hours back and about $18,000 of value a month, against about $20 of AI cost.

Which numbers are evidence and which are assumptions? The AI cost per check is the one measured input: across our production runs, about two and a half cents on Claude Sonnet and about two-tenths of a cent on Haiku, from the AI Gateway's own cost metadata. The "share caught first" is the assumption that matters most, and I won't claim it. That's what the pilot measures, against your reviewers' real decisions. Two more findings. Cheaper isn't automatically faster: Haiku cost about twelve times less but wasn't quicker, because it writes longer answers. And price per token doesn't predict cost per task: Gemini Flash cost about twice as much as Sonnet on the same draft. That's why we measure cost on every run. Platform pricing and implementation effort are in the commercial proposal, not this calculator.

**[Design rationale] Which model by default, and what drives speed.** The prototype defaults to Claude Sonnet, the more capable model. In a regulated setting, the costly mistake is missing a subtle breach, like an *implied* guarantee or an indirect client reference, not spending two cents more. Haiku produced the same flags on our guarantees example at a twelfth of the cost, but one draft isn't evidence. The pilot's evaluation set decides the default on measured recall, and switching is a dropdown, not a refactor. On speed, almost all of a check's time is the model, not the boundary, so the levers are fewer model round trips, fetching the always-needed context up front, and caching your rules library. Those are our first optimisations.

### Slide 13 · The proposal: "A 4-week pilot: one team, one channel, zero risk to your control"

We propose a four-week pilot, scoped small: one channel (we'd suggest investor email) and one writing team. It runs in shadow mode, alongside formal review rather than instead of it. Writers use the pre-check, reviewers carry on as today, and we compare the two. Nothing in your control process changes, so the pilot carries no compliance risk. Technically, this is where we move from prototype to your environment: the four-endpoint API in your AWS account in front of your systems, the shared token replaced by identity federated into your IAM, your own Bedrock credentials, and single sign-on in front of the portal.

We'd agree success criteria up front, so the final decision rests on evidence. We'd measure the share of reviewer send-backs the pre-check flagged first, the real version of the calculator's key assumption. We'd measure the false-flag rate, because a tool that cries wolf won't be adopted, and we'd want your writers to set what they'll tolerate. We'd measure time from first draft to approval, AI cost per approved piece, and an audited confirmation that no restricted values appeared in model inputs, which the audit log can prove because every record stores exactly what the model saw.

From Northbridge, we need a pilot team, an owner for the API in AWS, an owner for the compliance rules, and three to six months of past review outcomes so we measure against reality from day one. From Vercel: solution engineering, the portal and AI layer, the AI Gateway configuration, and a weekly readout.

**[Design rationale] Why shadow mode and a small scope.** Running alongside formal review means no risk to your control process. The trade-off is that time savings are measured indirectly, by comparing what the pre-check flagged with what reviewers sent back, rather than realised during the pilot. For a regulated firm that's the right order: evidence before reliance. One channel and one team gets you to a decision in four weeks, at the cost of not proving every channel at once, which is why cross-channel rollout is the decision at the end, not an assumption at the start. We've also left one capability for phase two: a "send to formal review" step that pauses for a reviewer's decision and writes it back to your record. It's valuable, but adding it now would widen the pilot before the core is proven.

### Slide 14 · Next steps: "A mutual plan to a decision in four weeks"

Here's the plan from today to a decision in four weeks, with owners on both sides. This week, you confirm the pilot channel and team and nominate API and Compliance owners. We send the API contract (four fully specified endpoints) and the security architecture, so your Risk team can start reviewing. In week one, we hold the security review with your Risk team, agree success criteria and capture the baseline, and in parallel stand up the API in your AWS with IAM federation and Bedrock credentials. In weeks two and three, the pilot team works in shadow mode, and we review results weekly: what it caught, what it flagged wrongly, and what it cost. In week four, we review results against the criteria and make a go or no-go decision on rolling out across channels.

The plan is short because the hard architectural questions are already answered, live, today. The pilot proves how it performs on your content, with your reviewers, in your environment.

### Slide 15 · The ask: "Let's run a 4-week pilot on one channel, in shadow mode, against your AWS"

Our ask: a four-week pilot, on one channel, in shadow mode, against your AWS. What you get: faster approvals, because writers fix predictable issues before submitting; consistent rule checks across every writer and channel; a measured cost for every piece of content, by campaign; and the best available models through Bedrock, with automatic failover. What you keep: your data, your entitlements, your restricted-data registry, your regulatory record and your AWS spend. Nothing moves, and the platform can't reach your database. What you risk: nothing in your control process, because the pilot runs alongside formal review.

*Then ask the closing question from BRIEFING.md ("What would you need to see to say yes to starting this week?") and stop talking until someone answers.*

---

## Prototype-only decisions (if a technical reviewer asks)

These shaped the prototype but aren't part of the pitch. Answer briefly if asked.

- **Deploys run from the command line, not Git.** The Vercel account has no GitHub connection, which needs an account-owner action. The repo is still the source of truth, with small commits and no rewritten history.
- **Database driver.** The stand-in API uses Neon's HTTP driver, one short query per request, which suits short serverless calls without a connection pool. In your AWS it would follow your standard pattern, for example RDS Proxy.
- **Unused variables on the API project.** The database integration added environment variables (AWS, Neon auth and gateway settings) the code doesn't use. A real deployment would remove them.
- **Draft size cap.** 4,000 characters, to bound cost on a public demo. In production, set it from your longest real content.
- **The human-review workflow.** Deferred to phase 2 to protect the core (see slide 13).
- **Going deeper:** [docs/TRADEOFFS.md](docs/TRADEOFFS.md) covers every decision as "chose / instead of / because / costs / when we'd change it".

## Facts behind the script

| Claim | Source |
|---|---|
| ~$0.025/check Sonnet, ~$0.002 Haiku | Averages of gateway-reported cost across production runs in `audit_log` |
| Gemini Flash ~$0.049 on the same draft | Single production run, served via Google Vertex |
| Every Claude run served by Bedrock | Gateway routing metadata (`finalProvider: bedrock`), on Vercel's Bedrock credentials |
| Haiku not faster | Average end-to-end 11.9 s (Haiku) vs 10.1 s (Sonnet) |
| Boundary adds ~2–6% | API hops ~0.2–0.6 s per run vs 5–15 s total |
| BYOK zero markup; $0.20 per 1,000 requests with fallback off | Vercel AI Gateway BYOK documentation |
| Models flagged ZDR / no-training | AI Gateway model catalogue, checked when the prototype was built |
| OIDC → IAM federation | Vercel documents OIDC access to AWS; **not tested** in this prototype. Say so if asked |
| Static IPs / PrivateLink / Secure Compute | Vercel networking docs: Static IPs on Pro and Enterprise, PrivateLink in Advanced Networking, Secure Compute on Enterprise with VPC peering |
| "Roughly half" the tokens with prefetch | **Estimate**, not measured |
| Bedrock-only filter blocks fallback to non-Bedrock models | Observed in a probe: `only` plus a Gemini fallback failed with "no available providers match the 'only' filter". Fallback to another Bedrock-served model is **not tested** |
