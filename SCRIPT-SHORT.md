# Script (short version)

Read this aloud while presenting **https://northbridge-portal-three.vercel.app/story.html**.

About **30–35 minutes**. *Italic lines in brackets* are cues for you; don't read them. **Bold** marks the phrases to stress.

Full-length version: [SCRIPT.md](SCRIPT.md) · Clicks and objections: [BRIEFING.md](BRIEFING.md)

---

## Part 1 · Why

### Slide 1 · Title

Thank you for your time today.

Here's our promise. Northbridge can use AI to catch compliance problems **before** a draft reaches review, **without a single restricted value leaving your AWS**.

That second half isn't small print. It's the principle we built everything around.

For a firm like yours, the question was never "can AI read a draft?" It was "can AI read a draft **without** creating a data, audit or dependency risk we'd have to explain to our regulator?" That's the question we set out to answer.

I'll cover three things. First, why this matters and how we'd approach it. Second, a **live demo**: a working prototype, not slides. Third, the economics and how we'd prove it in your environment.

I'll be upfront: at the end, I'll ask you for one thing, **a four-week pilot**. You can judge everything you see against that.

*[Next slide]*

---

### Slide 2 · What we heard from you

Before I show you anything, I want to check we heard you right. If we've got the problem wrong, nothing after this matters.

We heard four teams, each with a non-negotiable.

**Marketing** told us writers wait days for review, and most send-backs are for the same few mistakes. It's not one big failure. It's a constant tax of rework.

**Compliance** told us client names and embargoed performance figures can never go to a model. And every check must be on **your** record, not in a vendor's logs.

**Technology and Risk** told us your data and identity stay in AWS, you prefer Bedrock, and you won't depend on a single model. If one provider has a bad day, your content shouldn't stop.

**Finance** told us that if AI goes into production, they need to see what it costs, campaign by campaign.

What struck us is that only one of those is about the AI itself. The rest are about **control**: who can see what, who keeps the record, and who pays.

So we built a system where the model has **the least access of anything in it**.

Did we get that right?

*[Pause. Let them answer. Note any numbers they give you, such as drafts per month and send-back rate, for slide 12.]*

---

### Slide 3 · The cost of standing still

Let me describe the loop as we understand it.

A writer drafts a piece against a Workfront request and submits it. It waits in the review queue. Often it comes back for something predictable: "guaranteed returns", "risk-free", "the best fund in Europe", a missing risk warning, or a client named without permission. The writer fixes it, resubmits, and waits again.

That costs you in four ways.

**Speed.** Each loop takes days, and campaign dates slip.

**Expert time.** Your reviewers are skilled people. Every hour spent catching a missing risk warning is an hour not spent on the real judgement calls.

**Consistency.** When different people apply the same rule across different channels, they apply it differently. That inconsistency is a risk in itself.

**Momentum.** Your AI plans have been held back, rightly, by data and audit concerns. Meanwhile, there's a real risk that teams start using unapproved AI tools because there's no approved way to do it.

I'm not putting numbers on this slide, because they'd be our guesses about your business. After the demo, we'll use **yours**.

*[Next slide]*

---

### Slide 4 · Our approach

Here's the idea in one line.

**Vercel runs the parts that change fast**: the portal your writers use, the logic that runs each check, and the AI itself. **You keep the parts you're accountable for**: your data, your entitlements (who is allowed to see what) and your regulatory record.

That gives us three rules.

Your writers' browsers **only talk to Vercel**. No new tools, and no direct calls to your systems or to an AI provider.

Vercel **only talks to your API**, over a secure, authenticated connection.

And Vercel **never talks to your database**. Your API is the gate, and your API decides what leaves.

This isn't a promise. It's **how it's wired**. The Vercel project holds no database credentials at all. Its only settings are the address of your API, a key to call it, and which AI model to use. It doesn't even contain the software needed to talk to a database. There is simply nothing there that could reach your data.

We did consider a simpler design, where the portal reads your database directly. We rejected it, because decisions about who can see what must stay **with you**, next to the data.

That choice has a cost, and I'll be specific. Each check makes extra trips across the network to your API. We measured them: together they add about **2 to 6 percent** to each check. The AI model takes the other ninety-plus percent.

One honest note. In today's prototype, both sides sit in one Vercel account. In production, your data lives in **your** AWS account, on a private network with no public address. Vercel never holds the keys, so nobody on our side could hand them over even by mistake.

And because the connection between us is just four simple endpoints, moving from this prototype to your real systems is **a change of address and login**, not a rebuild.

*[Next slide]*

---

### Slide 5 · How it works

Let me walk you through one check, step by step. It makes **four calls into your API**.

**First, your API cleans the draft.** It compares the text against a restricted list stored in your database, with client names, embargoed figures and anything Compliance has flagged, and swaps them for placeholders. Only the cleaned text comes back. **Your restricted list never leaves AWS.**

**Second, the model asks for the Workfront request**, to learn the channel and the audience. Your API removes restricted fields, like the client name, before it answers.

**Third, the model asks for your approved-language rules** for that channel. They're read live from your rules library, never copied anywhere.

**Fourth, after the model answers, your API writes the audit record**: which model ran, where it ran, what it cost, and what was withheld.

So the model **only ever sees redacted text**. Its requests go through the Vercel AI Gateway, which prefers Amazon Bedrock and can switch to a backup model automatically.

The model doesn't send back an essay. It sends back a **structured result**: pass or fail, and for each problem, the rule it breaks, the exact words, and a suggested rewrite. That structure is what lets us check the answer with code, offer one-click fixes, and keep a clean record.

There are also some safety limits built in. Each check is capped in how many steps it can take, and every call to your API has a time limit, so a slow system makes the check fail cleanly instead of hanging. And the writer sees each step live as it happens.

Two design choices are worth naming.

**We redact inside your API.** We looked at the alternatives. Redacting in the portal would mean sending your client list to Vercel, which is the very leak we're trying to prevent. Telling the model "don't repeat client names" would still **show** it the names. Only redacting at the source guarantees the model never sees them.

The weakness today is that we match **exact terms**. A paraphrase like "our new Norwegian pension client" could slip through. In production, we'd add smarter detection, still running in **your** cloud. And because the restricted list is data in your database, not code, **Compliance can add a new name and it takes effect on the next check**, with no software release.

**We let the model call tools** to fetch what it needs, instead of sending everything up front. That's more flexible: adding a new check, like "look at the fund factsheet", is just another tool. And it gives one clear, auditable path to your data. The cost is three model calls per check instead of one. Sending the essentials up front would probably cut that roughly in half (that's an estimate), so it's the first thing we'd optimise.

*[Next slide]*

---

### Slide 6 · What each team gets

Every feature here answers something one of you told us.

**Marketing** gets feedback before they submit, not after a reviewer bounces it. Each flag names the exact rule and offers a rewrite they can apply in one click. Missing disclosures are added word for word from your library. And it all happens inside the portal writers already use, so there's no new tool to adopt.

**Compliance** keeps control. The rules are yours. The restricted list is yours, and changes take effect immediately. And every check, including failed ones, is written by your system into your audit log.

**Technology and Risk** get resilience and AWS alignment. Bedrock is the preferred provider. If the main model fails, the system switches to a backup automatically. And there are no AI passwords stored anywhere in the application, because it signs in using short-lived credentials issued by the platform.

**Finance** gets visibility. Every single check has a measured cost, not an estimate, linked to its Workfront request and its campaign, in your own database. You can answer "what did AI cost on this campaign?" from your own records.

*[Next slide]*

---

### Slide 7 · Why Vercel

You might fairly ask: why not build this ourselves on Lambda and Bedrock?

You could. And AWS stays your data platform either way. Nothing here moves out of AWS. The question is who builds and maintains the layer **above** it.

Let me go through what that layer involves.

**Choosing and switching models.** Built yourself, every AI provider is a separate integration your team maintains, and backup logic is code you write and test. With Vercel, it's one connection to many models, and **failover is a setting**: an ordered list.

**Cost tracking.** Built yourself, you'd write your own metering for every call. With Vercel, **cost comes back on every request**, along with labels you choose, ready to link to campaigns.

**The AI plumbing.** Calling tools, checking the structure of answers and handling retries takes a few lines with Vercel's AI SDK, instead of a framework your team builds from scratch.

**The writer experience.** Your portal is **already on Vercel**, so this appears where your writers already work, not in a new application you'd have to build, host and secure.

**Security.** There's no AI password to store or rotate.

On Bedrock, let me be precise, because it matters for your AWS commitment. In the prototype, Bedrock runs on **Vercel's** account. In the pilot, we plug in **your** Bedrock credentials. Then the usage bills to **your AWS account**, with **no markup** on the AI costs, and counts toward your commitment. You can also tell the system **never** to fall back to Vercel's account, so every request stays on yours. That costs a small fee, about twenty cents per thousand requests.

There's one choice we'd leave to you. We set Bedrock as **preferred**, not **only**. Preferred means that if Bedrock has a problem, the same model can be served from another provider, so your work doesn't stop. Bedrock-only keeps everything on AWS, but you lose that safety net. It's a trade-off between **where** the AI runs and **how resilient** it is. Either way, it's one line of configuration.

*[Next slide]*

---

### Slide 8 · Built with your Risk team in the room

I'd rather you hear the gaps from me than find them in your security review.

**Here's what's proven today.**

Restricted data is removed inside your API, before the model sees anything.

Vercel has no database access, and any call without the right key is **blocked**.

Every check is recorded, **including failures**. A record that only captures successes isn't really a record.

And the model doesn't get the final say. Code checks every answer. If the model cites a rule that isn't in your library, it's removed. The pass or fail result is worked out from the problems found, so the model can't contradict itself. And if the model never loaded your rules, the check **fails safe**.

**Here's what we'd harden together in the pilot.**

The prototype uses a shared password between the portal and your API. That's fine for a demo, not for production. We'd replace it with **short-lived credentials** that your AWS identity system trusts, with nothing long-lived to manage.

We'd connect your Bedrock account, as I mentioned.

We'd add smarter redaction that catches paraphrases, running **in your cloud**.

We'd lock the audit log so it can **only be added to**, never edited. And if the record can't be written, the check would stop rather than continue.

And we'd add single sign-on, usage limits and spending budgets.

On the record itself: we store a **fingerprint** of the original draft, proving exactly what was checked, plus the redacted text the model actually saw. We deliberately don't store the full original, so restricted content isn't copied into a second place.

One limit to be clear about. Our code checks catch **inconsistent** answers, but not **missed** ones. If the model overlooks a problem, code won't notice. That's why this is a **pre-check**, not a replacement for your reviewers, and why the pilot measures how often it misses.

On networking, Vercel offers a range of options for connecting privately to your AWS, from fixed IP addresses you can allow-list to a fully private, dedicated network. The strongest of those are Enterprise features, so we'd include that in the commercial conversation.

And to answer a question you may be thinking: **restricted values never leave your AWS**. The redacted draft does pass through Vercel to the AI model. So we only use models that **keep no data and don't train on it**. And with your Bedrock credentials, the AI runs on your own account.

*[Next slide]*

---

### Slide 9 · What you're about to see

You're about to see five things. Each one answers one of your non-negotiables.

First, a draft goes in and results come out, and you'll watch it cross into your API live. Second, a draft that fails gets fixed in a couple of clicks. Third, a draft with a confidential client, and exactly what the model received. That's the one I'd ask Compliance to watch most closely. Fourth, your side of the boundary. And fifth, switching models and taking one offline.

*[Switch to the browser.]*

---

## Part 2 · See it

### Slide 10 · Live demo

This is a working prototype, live on public URLs.

There are two views. The **portal** is what your writers see, on Vercel. The **console** is what **you** see, from inside your boundary.

Across the top are four example drafts, each linked to a Workfront request. On the right is the **live trace**. Blue is Vercel. Orange is your cloud. The dotted line between them is your boundary. Every time something crosses it, you'll see it, with how long it took.

*[Talk over the trace during every run. Each takes 5 to 15 seconds. Never wait in silence.]*

#### Step 1 · Clean email

*[Click 01 Clean email.]*

This is a quarterly investor email that should pass.

Watch the trace. First, your API checks the draft for restricted content. Nothing found.

Now the model starts, and asks your API for the Workfront request. It's an email, for retail investors.

Then it asks for your rules for email. There are seven: six that apply everywhere, plus one for email.

And now your API records the result.

It **passes**, with no problems. The model didn't guess your rules. It **read them from your library**, through a door you control.

#### Step 2 · Guaranteed returns

*[Click 02 Guaranteed returns.]*

This LinkedIn post promises "guaranteed returns of 7% a year" and calls the fund "a risk-free way to put your cash to work". I suspect you've seen this one before.

It **fails**, with several high-severity problems. Each one names your rule, quotes the exact words, and suggests a compliant rewrite. For example: "aims to deliver returns of 7% a year, although this is not guaranteed."

*[Click a flag.]* Click a problem and the draft jumps straight to it.

It also spotted what's **missing**: the capital-at-risk warning and the link to full disclosures. Those can be added word for word from your library.

*[Click Apply fixes, then Re-run.]* I'll apply the fixes and check it again.

It **passes**. Your writer fixed it in seconds, **before** it ever reached a reviewer. That's the change in day-to-day experience: not a red light three days later, but a rewrite right now.

#### Step 3 · The confidential client

*[Click 04. Slow down here; this is the key moment.]*

This is the one that matters most to Compliance.

This newsletter announces a new mandate. It names a confidential client, Halvorsen Pension Trust, and quotes an embargoed return of 11.2 percent. Both are restricted.

Look at the very first step. **Before anything left your cloud**, your API replaced two things: the client name and the unreleased figure.

Now look at the request for the Workfront record. Your API removed two more fields from it: the client name and the unreleased performance. That's a different mechanism, removing whole fields rather than words, enforcing the same rule.

*[Open Model's view.]* This is **exactly** what the model received, word for word. Those black bars are your client and your figure. **The model never saw them**, and it couldn't have.

And it still caught the problem. It knows a confidential client was named without consent, without ever knowing who.

Notice there's no one-click fix on these. The model never saw the original words, so it can't safely rewrite them. A person has to make that edit. That's exactly the behaviour you want.

Is that the level of control you'd need?

*[Pause for an answer. If there's a "but", note it and come back to it in Q&A.]*

#### Step 4 · Your side

*[Switch to the Console tab.]*

This is **your** view, from inside your boundary.

At the bottom, every check I just ran: the result, the model, **Amazon Bedrock** as the provider, how many items were withheld, and what each one cost. It updates every few seconds.

On the right is your restricted list, the one your Compliance team would own. Even this page shows only field names and **counts**. Never the actual values.

*[Click "forge a record".]* Now, this is anyone on the internet trying to add a fake record to your audit log, without a key.

**Blocked.** The boundary held.

And this tile at the top: "Portal database access: **None**."

#### Step 5 · Choice, failover and cost

*[Back to the portal. Run 02 again. Scroll down to Governance.]*

Let's look at the governance panel for this check.

It ran on Claude Sonnet, through **Amazon Bedrock**, and cost about **two and a half cents**. You can see the time each step took: almost all of it is the AI model, not the trips to your API. And there's the audit number, the same one you just saw in your console.

*[Switch to Haiku. Run.]* Now I'll switch to a different model. No code change, just a different choice.

Same problems found on this draft, for about **twelve times less**. That's a decision your business can make with evidence, not on a vendor's word.

*[Back to Sonnet. Turn on Simulate primary outage. Run.]* Now I'll take the main model offline, as if it were having an outage.

Look at the routing section. The system tried Sonnet, it failed, and it **switched to the backup automatically**, still on Bedrock. Your work didn't stop, and the record shows **both** attempts.

*[Turn the outage off. Open the console's AI spend by campaign.]*

And for Finance: here's **AI spend by campaign**. Every check's cost is linked to its campaign inside your own database, so Finance can see it without anyone needing a Vercel login.

*[Switch back to the deck.]*

---

## Part 3 · How we get there

### Slide 11 · What you just saw

Let's go back to what you told us at the start.

You said restricted data can't reach a model. You saw the black bars. **Check.**

You said Vercel can't touch your database. You saw there are no credentials, and that unauthorised calls are blocked. **Check.**

You said every check must be on your record. You saw the audit number appear in your console. **Check.**

You said no single-model dependency. You saw three models, and an automatic switch when one failed. **Check.**

You said cost must be visible by campaign. You saw it, in your own database. **Check.**

And writers went from fail to pass in two clicks, before review. **Check.**

Is there anything on your list we haven't shown you?

*[If yes, write it down: "Let's make that a goal for the pilot."]*

---

### Slide 12 · The economics

I haven't shown you a return-on-investment number yet. Any number I brought would be a guess about your business.

So let's use **yours**.

*[Type in their numbers: drafts per month, percent sent back, hours lost per send-back, hourly cost.]*

Here's how it works. Your drafts each month, times the share sent back for predictable problems, times the share the pre-check catches first, gives the send-backs you avoid. Multiply by the hours each one costs, and you get the time returned to your team, and its value.

On the other side is the AI cost: drafts, times how many checks a writer runs on each, times the cost per check.

With the example numbers on screen (400 drafts, 30 percent sent back, 60 percent caught, three hours at 85 dollars), that's about **$18,000 a month** of time back, against about **$20** of AI cost.

The one number here that's **measured**, not estimated, is the AI cost: about **two and a half cents** a check on Sonnet, and about **a fifth of a cent** on Haiku.

The biggest unknown is how many problems the pre-check catches first. I won't guess that. **That's exactly what the pilot measures.**

Two things we learned along the way. **Cheaper isn't always faster**: Haiku was twelve times cheaper but no quicker, because it writes longer answers. And **the price per word doesn't predict the price per task**: when we tried Google's Gemini Flash on the same draft, it cost about **twice** as much as Sonnet. That's why we measure the cost of every single check instead of estimating.

We start on Sonnet, the stronger model, because in your world the costly mistake is missing something subtle, like an implied guarantee, not spending an extra two cents. If Haiku proves good enough in the pilot, switching is just a dropdown.

*[Next slide]*

---

### Slide 13 · The pilot

Here's what we propose.

**Four weeks. One team. One channel.** We'd suggest investor email.

It runs in **shadow mode**, alongside your formal review, not instead of it. Writers can use the pre-check, and reviewers carry on exactly as they do today. Nothing in your current process changes, so there's **no risk to your control**.

The trade-off with shadow mode is that we **measure** the time savings rather than bank them during the pilot. For a regulated firm, we think that's the right order: evidence before reliance.

This is also where we move from prototype to your real environment. We set up the four connection points in **your** AWS, connect to your identity system, plug in your Bedrock account, and put single sign-on in front of the portal.

We agree success measures with you up front, so the decision at the end is based on evidence:
how many reviewer send-backs it caught first,
how many false alarms your writers will accept,
time from first draft to approval,
cost per approved piece,
and **proof from the audit log that no restricted value reached the model**.

From you, we need a pilot team, an owner for the API in AWS, a Compliance owner for the rules, and three to six months of past review results, so we can measure against reality from day one. From us: the engineering, the AI layer and a weekly update.

There's one feature we've deliberately saved for later: a "send to formal review" step that waits for a reviewer's decision and records it. It's valuable, but adding it now would widen the pilot before the core is proven.

*[Next slide]*

---

### Slide 14 · Next steps

Here's a plan to a decision in four weeks, with owners on both sides.

**This week**, you confirm the channel, the team and the owners. We send the API design and the security architecture, so your Risk team can start reviewing.

**In week one**, we hold the security review with your Risk team, agree the success measures and record the starting point. In parallel, we set up in your AWS.

**In weeks two and three**, the pilot runs in shadow mode. Every week, we show you what it caught, what it got wrong, and what it cost.

**In week four**, we review the results against what we agreed, and decide together: go or no-go for rolling out to more channels.

It can be this short because the hardest questions, about data, control and the record, were answered **live, today**. What the pilot proves is how it performs on **your** content, with **your** reviewers, in **your** environment.

*[Next slide]*

---

### Slide 15 · The ask

So here's our ask: **a four-week pilot**, on one channel, in shadow mode, in your AWS.

**You get** faster approvals, consistent checks, a cost for every piece of content by campaign, and Bedrock with automatic failover.

**You keep** your data, your restricted list, your record and your AWS spend. Nothing moves, and Vercel can't reach your database even if it tried.

**You risk** nothing in your current process, because it runs alongside your reviewers, not instead of them.

**What would you need to see to say yes to starting this week?**

*[Stop talking. Wait for an answer. Repeat back what they said, agree an owner, and set a date before you leave.]*
