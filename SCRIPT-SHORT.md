# Script (short version)

Read this aloud while presenting **https://northbridge-portal-three.vercel.app/story.html**.

About **25 minutes**. *Italic lines in brackets* are cues for you; don't read them. **Bold** marks the phrases to stress.

Longer version: [SCRIPT.md](SCRIPT.md) · Clicks and objections: [BRIEFING.md](BRIEFING.md)

---

## Part 1 · Why

### Slide 1 · Title

Thank you for your time today.

Here's our promise. Northbridge can use AI to catch compliance problems **before** a draft reaches review, **without a single restricted value leaving your AWS**.

That second half isn't small print. It's the principle we built everything around.

I'll cover three things: why this matters, a live demo, and how we'd prove it in your environment. At the end, I'll ask you for one thing: **a four-week pilot**.

*[Next slide]*

---

### Slide 2 · What we heard from you

Before I show you anything, I want to check we heard you right.

We heard four teams, each with a non-negotiable.

**Marketing** told us writers wait days for review, and most send-backs are for the same few mistakes.

**Compliance** told us client names and embargoed figures can never go to a model, and every check must be on **your** record.

**Technology and Risk** told us your data stays in AWS, you prefer Bedrock, and you won't depend on a single model.

**Finance** told us they need to see what AI costs, campaign by campaign.

Only one of those is about the AI itself. The rest are about **control**. So we built a system where the model has the least access of anything in it.

Did we get that right?

*[Pause. Let them answer. Note any numbers they give you for slide 12.]*

---

### Slide 3 · The cost of standing still

Today, a draft goes into the review queue. It often comes back for something predictable: "guaranteed returns", "the best fund", a missing risk warning. Then it goes round again.

Each loop costs **days**. It uses your reviewers' **expert time** on things software could catch in seconds. And the same rule gets applied differently by different people.

There's a strategic cost too. Your AI plans have been held back, rightly, by data and audit concerns.

I'm not putting numbers on this yet. After the demo, we'll use **yours**.

*[Next slide]*

---

### Slide 4 · Our approach

Here's the idea in one line.

**Vercel runs the parts that change fast**: the portal, the orchestration and the AI. **You keep the parts you're accountable for**: your data, your entitlements and your record.

That leads to three rules. Your writers' browsers only talk to Vercel. Vercel only talks to your API. And Vercel **never** talks to your database.

This isn't a promise. It's **how it's wired**. The Vercel project has no database credentials at all. The only way it can reach your data is by asking your API, and your API decides what leaves.

We did consider a simpler design, where the portal reads your database directly. We rejected it, because decisions about who can see what must stay with you. The cost is an extra network hop. We measured it: about **2 to 6 percent** of each check. The model takes the rest.

One honest note. In today's prototype, both sides sit in one Vercel account. In production, your data lives in **your** AWS account, on a private network, and Vercel never holds the keys.

*[Next slide]*

---

### Slide 5 · How it works

Here's one check, step by step. It makes **four calls into your API**.

**First**, your API cleans the draft. It removes restricted names and figures, so your restricted list never leaves AWS.

**Second and third**, the model asks for two things: the Workfront request and your approved-language rules. Your API removes restricted fields before it answers.

**Fourth**, your API writes the audit record.

So the model **only ever sees redacted text**. Its requests go through the Vercel AI Gateway, which prefers Amazon Bedrock and can fall back automatically.

Two design choices are worth naming.

We redact **inside your API**. Redacting in the portal would mean sending your client list to Vercel. Telling the model "don't repeat names" would still show it the names. The weakness today is that we match exact terms, so a paraphrase could slip through. In production, we'd add smarter detection, running in **your** cloud.

We also let the model **call tools** to get data, instead of sending everything up front. That's more flexible, and it gives you one clear, auditable path to your data. It does mean three model calls per check instead of one, which is our first thing to optimise.

*[Next slide]*

---

### Slide 6 · What each team gets

Every feature here answers something you told us.

**Marketing** gets flags that cite the exact rule, with one-click rewrites, inside the portal writers already use.

**Compliance** keeps the rules, the restricted list and the audit log. You can change a rule without waiting for a software release.

**Technology and Risk** get Bedrock as the preferred provider, automatic failover, and no AI keys stored anywhere.

**Finance** gets a measured cost on every check, linked to the campaign in your own database.

*[Next slide]*

---

### Slide 7 · Why Vercel

You might ask: why not build this ourselves on Lambda and Bedrock?

You could. And AWS stays your data platform either way. The difference is everything **above** it.

With Vercel, **failover is a setting**, not code you write. **Cost comes back on every request.** The AI plumbing is a few lines of code. And your portal is **already on Vercel**, so this appears where your writers already work.

On Bedrock, let me be precise. In the prototype, Bedrock runs on **Vercel's** account. In the pilot, we plug in **your** Bedrock credentials. Then the usage bills to **your AWS account**, with **no markup**, and counts toward your commitment.

There's one choice we'd leave to you. We set Bedrock as **preferred**, not **only**. Preferred means that if Bedrock has a problem, we can still serve the model elsewhere. Bedrock-only keeps everything on AWS, but you lose that safety net. Either way, it's one line of configuration.

*[Next slide]*

---

### Slide 8 · Built with your Risk team in the room

I'd rather you hear the gaps from me than find them in your security review.

**Here's what's proven today.** Restricted data is removed inside your API. Vercel has no database access, and calls without a token are blocked. Every check is recorded, **including failures**. And the model doesn't have the final say: code checks its answer and **fails safe** if anything is missing.

**Here's what we'd harden together in the pilot.** We'd replace the prototype's shared password with short-lived credentials trusted by **your AWS IAM**. We'd connect your Bedrock account. We'd add smarter redaction in your cloud. We'd lock the audit log so it can only be added to. And we'd add single sign-on, rate limits and budgets.

One limit to be clear about. Our code checks catch **inconsistent** answers, but not **missed** ones. That's why this is a **pre-check**, not a replacement for your reviewers.

And to answer a question you may be thinking: **restricted values never leave your AWS**. The redacted draft does pass through Vercel to the model. So we only use models that **keep no data and don't train on it**. With your Bedrock credentials, the AI runs on your own account.

*[Next slide]*

---

### Slide 9 · What you're about to see

You're about to see five things. Each one answers one of your non-negotiables.

*[Read the five bold lines on the slide. Then switch to the browser.]*

---

## Part 2 · See it

### Slide 10 · Live demo

This is a working prototype, live on public URLs.

There are two views. The **portal** is what your writers see, on Vercel. The **console** is what **you** see, from inside your boundary.

On the right is the **live trace**. Blue is Vercel. Orange is your cloud. The dotted line is your boundary. Every time something crosses it, you'll see it.

*[Talk over the trace during every run. Each takes 5 to 15 seconds.]*

#### Step 1 · Clean email

*[Click 01 Clean email.]*

First, your API checks the draft for restricted content. Nothing found.

Now the model asks your API for the Workfront request… then for your seven email rules… and now your API records the result.

It **passes**. The model didn't guess your rules. It **read them from your library**.

#### Step 2 · Guaranteed returns

*[Click 02 Guaranteed returns.]*

This LinkedIn post promises "guaranteed returns of 7% a year".

It **fails**. Each flag names your rule, quotes the exact words, and suggests a compliant rewrite.

*[Click a flag.]* Click a flag and the draft jumps straight to the problem.

*[Click Apply fixes, then Re-run.]* I'll apply the fixes and run it again.

It **passes**. Your writer fixed it in seconds, **before** it ever reached a reviewer.

#### Step 3 · The confidential client

*[Click 04. Slow down here; this is the key moment.]*

This is the one that matters most to Compliance.

This newsletter names a confidential client and quotes an embargoed return.

Look at the first step. **Before anything left your cloud**, your API replaced both the client name and the figure.

When the model asked for the Workfront record, your API removed two more restricted fields.

*[Open Model's view.]* This is **exactly** what the model received. Those black bars are your client and your figure. **The model never saw them.**

And it still caught the problem. It knows a confidential client was named, without knowing who.

Notice there's no one-click fix here. The model never saw the original words, so a person has to make that edit. That's the right behaviour.

Is that the level of control you'd need?

*[Pause for an answer.]*

#### Step 4 · Your side

*[Switch to the Console tab.]*

This is **your** view.

Every check I just ran is here: the result, the model, **Amazon Bedrock** as the provider, what was withheld, and what it cost.

Your restricted list shows only field names and **counts**. Never the values.

*[Click "forge a record".]* This is anyone on the internet trying to add a fake record to your audit log, without a password.

**Blocked.** The boundary held.

#### Step 5 · Choice, failover and cost

*[Back to the portal. Run 02 again. Scroll to Governance.]*

This check ran on Claude Sonnet, through Amazon Bedrock, and cost about **two and a half cents**.

*[Switch to Haiku. Run.]* Now I switch to a different model. No code change.

Same result on this draft. About **twelve times cheaper**.

*[Back to Sonnet. Turn on Simulate primary outage. Run.]* Now I'll take the main model offline.

The gateway tried Sonnet, it failed, and it **switched to the backup automatically**, still on Bedrock. Your work didn't stop, and the record shows both attempts.

*[Turn the outage off. Open the console's AI spend by campaign.]*

And for Finance: here's **AI spend by campaign**, calculated in your own database.

*[Switch back to the deck.]*

---

## Part 3 · How we get there

### Slide 11 · What you just saw

Let's go back to what you told us.

No restricted data reached the model. **Check.**
Vercel couldn't touch your database. **Check.**
Every check landed on your record. **Check.**
No single-model dependency. **Check.**
Cost by campaign. **Check.**
And writers went from fail to pass in two clicks. **Check.**

Is there anything on your list we haven't shown you?

*[If yes, write it down: "Let's make that a pilot goal."]*

---

### Slide 12 · The economics

I haven't shown you a return-on-investment number yet. Any number I brought would be a guess about your business.

So let's use **yours**.

*[Type in their numbers: drafts per month, percent sent back, hours lost per send-back, hourly cost.]*

The one number here that's **measured**, not estimated, is the AI cost: about **two and a half cents** a check on Sonnet, and about **a fifth of a cent** on Haiku.

Even with careful assumptions, the AI cost is **tiny** next to the reviewer time you get back.

The biggest unknown is how many problems the pre-check catches first. I won't guess that. **That's exactly what the pilot measures.**

We start on Sonnet, the stronger model, because in your world the costly mistake is missing something subtle. If Haiku proves good enough in the pilot, switching is just a dropdown.

*[Next slide]*

---

### Slide 13 · The pilot

Here's what we propose.

**Four weeks. One team. One channel.**

It runs in **shadow mode**, alongside your formal review. Nothing in your current process changes, so there's **no risk to your control**.

We set it up in **your** AWS, with your identity system and your Bedrock account.

We agree success measures with you up front: how many issues it caught first, how many false alarms writers will accept, time to approval, cost per approved piece, and **proof that no restricted value reached the model**.

From you, we need a pilot team, an API owner, a Compliance owner, and a few months of past review results. From us: the engineering, the AI layer and weekly updates.

*[Next slide]*

---

### Slide 14 · Next steps

Here's a plan to a decision in four weeks.

**This week**, you confirm the channel and the owners. We send the API design and security architecture for your Risk team.

**In week one**, we do the security review and set up in your AWS.

**In weeks two and three**, the pilot runs, with an update every week.

**In week four**, we review the results together and decide: go or no-go.

It can be this short because the hardest questions were answered **live, today**.

*[Next slide]*

---

### Slide 15 · The ask

So here's our ask: **a four-week pilot**, on one channel, in shadow mode, in your AWS.

**You get** faster approvals, consistent checks, cost by campaign, and Bedrock with failover.

**You keep** your data, your restricted list, your record and your AWS spend.

**You risk** nothing in your current process.

**What would you need to see to say yes to starting this week?**

*[Stop talking. Wait for an answer. Then agree an owner and a date.]*
