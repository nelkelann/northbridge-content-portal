# Script (short version)

Read this aloud while presenting **https://northbridge-portal-three.vercel.app/story.html**.

It takes about **35–40 minutes**. *Italic lines in brackets* are cues for you, not words to say. **Bold** marks the phrases to stress.

Full-length version: [SCRIPT.md](SCRIPT.md) · Clicks and objections: [BRIEFING.md](BRIEFING.md)

---

## Part 1 · Why

### Slide 1 · Title

Thank you all for your time today. I want to start with a promise, because everything you'll see in the next half hour is evidence for it. We believe Northbridge can use AI to catch compliance problems **before** a draft reaches your review team, and do it **without a single restricted value leaving your AWS**.

That second half of the sentence isn't small print. It's the principle we built the whole solution around. For a firm like yours, the question was never "can AI read a marketing draft?" Of course it can. The real question is "can AI read a draft **without creating a data, audit or provider risk** we'd have to explain to our regulator?" That's the question we set out to answer.

We'll do this in three parts. First, I'll play back what we heard from your teams, what the current process is costing you, and how we'd approach it. Second, I'll show you a **working prototype, live**, not a set of slides. Third, we'll go through the economics using your own numbers, and how we'd prove this safely in your environment.

I'll be upfront about where this is going. At the end, I'm going to ask you for one thing: **a four-week pilot**. So please judge everything you see against that. One quick note: the prototype uses made-up Northbridge data, so the clients, figures and rules are all fictional.

*[Next slide]*

---

### Slide 2 · What we heard from you

Before I show you anything, I want to make sure we heard you correctly. If we've got the problem wrong, nothing after this slide matters. We spoke to four teams, and each one gave us something they won't compromise on.

**Marketing** told us that writers wait days for review, and that most drafts come back for the same handful of mistakes. It's not one big failure. It's a steady tax of rework on problems everyone has seen before.

**Compliance** told us two things that really come down to one principle. Client names and embargoed performance figures must never be sent to an AI model. And every check must be recorded on **your** systems, not sitting in a vendor's logs somewhere.

**Technology and Risk** told us AI can only run on providers you've approved, and today that's Bedrock. And you have to be able to **prove** which one ran every check, not just say it was set up that way.

**Finance** told us that AI spend has to show up **in your own books**, by campaign, like any other cost.

What struck us is that only one of those four is really about the AI. The other three are about **control**: who can see what, who keeps the record, and who pays. So we designed a system where the AI has **the least access of anything in it**. Did we get that right?

*[Pause and let them answer. Write down any numbers they mention, like drafts per month or how often drafts come back. You'll use them on slide 12.]*

---

### Slide 3 · The cost of standing still

Let me describe the process as we understand it today. A writer drafts a piece of content against a Workfront request and submits it. It joins the queue for formal compliance review. Quite often it comes back for something predictable: a phrase like "guaranteed returns" or "the best fund in Europe", a missing risk warning, or a client named without permission. The writer fixes it, resubmits, and waits again.

That loop costs you in four ways. The first is **speed**. Each round trip takes days, and campaign dates slip. The second is **expert time**. Your reviewers are skilled people, and every hour they spend spotting a missing risk warning is an hour they're not spending on the difficult judgement calls that really need them.

The third is **consistency**. When different people apply the same rule across different channels, they apply it slightly differently, and that inconsistency is a risk in its own right. The fourth is **momentum**. Your AI plans have been held back, quite rightly, by concerns about data and audit. But while there's no approved way to use AI, there's a real risk that people start using unapproved tools on their own.

I'm deliberately not putting numbers on this slide, because any number I picked would be a guess about your business. After the demo, we'll put **your** numbers into a calculator together.

*[Next slide]*

---

### Slide 4 · Our approach

Here's our approach, and it fits on one line. **Vercel runs the parts that change fast**: the portal your writers use, the logic that runs each check, and the AI itself. **You keep the parts you're accountable for**: your data, your entitlements, meaning who is allowed to see what, and your regulatory record.

That gives us three simple rules. Your writers' browsers **only ever talk to Vercel**, through the portal they already use, so there are no new tools and no direct connections to your systems. Vercel **only talks to your API**, over a secure, password-protected connection. And Vercel **never talks to your database**. Your API is the front door, and your API decides what is allowed to leave.

This isn't a promise you have to take on trust. It's **how the system is wired**. The Vercel project has no database login at all. Its only settings are the address of your API, a key to call it, and which AI model to use. It doesn't even include the software needed to talk to a database. There's simply nothing there that could reach your data, even by accident.

We did consider a simpler design, where the portal reads your database directly. It would have meant fewer moving parts. We rejected it, because the decisions about who can see what should stay **with you**, right next to the data. That choice does have a cost: each check makes a few extra trips across the network to your API. We measured them, and together they add about **2 to 6 percent** to each check. The AI model takes up almost all of the rest.

One honest note. In today's prototype, both sides sit in one Vercel account, so the separation is a setting we chose. In production, your data lives in **your own AWS account**, on a private network with no public address. Vercel never holds the keys, so nobody on our side could hand them over, even by mistake. And because the connection between us is just four simple endpoints, moving from this prototype to your real systems is **a change of address and login**, not a rebuild.

*[Next slide]*

---

### Slide 5 · How it works

Let me walk you through what happens when a writer clicks "check". It's worth going step by step, because the order is where the protection comes from. Each check makes **four calls into your API**.

**First, your API cleans the draft.** Northbridge keeps a list of things that must never leave, like client names and embargoed figures. Your API compares the draft against that list and covers up anything that matches, a bit like using a black marker on a printed page. "Halvorsen Pension Trust" becomes a label that just says "client". Only the cleaned-up copy is sent onward, so **your list of secrets never leaves AWS**.

**Second, the AI asks your API for the Workfront request**, so it knows the channel and the audience. Before answering, your API removes any restricted fields, like the client's name. **Third, the AI asks for your approved-language rules** for that channel. They're read live from your library every time, and never copied anywhere else. **Fourth, once the AI has answered, your API writes the audit record**: which model ran, where it ran, what it cost, and what was hidden.

So the AI **only ever sees the cleaned-up text**. Its requests go through the Vercel AI Gateway, which enforces **your provider policy: Bedrock only**. Bedrock is the approved provider, and nothing is served anywhere else. If a request asks for a model Bedrock doesn't offer, the gateway refuses it. And the AI doesn't send back an essay. It sends back a **structured answer**: pass or fail, and for each problem, the rule it breaks, the exact words and a suggested rewrite. That structure is what lets us double-check its answer with code and offer one-click fixes.

We made two design choices here that are worth explaining. The first is **where the covering-up happens**. We could have done it in the portal, but that would mean sending your list of client names to Vercel, which is exactly the leak we're trying to avoid. We could have told the AI "please don't repeat client names", but that still **shows** it the names. Only covering them up inside your API guarantees the AI never sees them.

The limit today is that it matches **exact words** on the list. If a writer says "our new Norwegian pension client" instead of the name, it won't be caught. In production we'd add smarter detection, still running in **your** cloud. And because the list is just data in your database, **Compliance can add a new name and it takes effect on the very next check**, without any software release.

The second choice is that **the AI fetches what it needs** using these tool calls, rather than us sending it everything up front. That makes it easy to add new checks later, and it gives one clear, auditable path to your data. The cost is three calls to the AI per check instead of one. Sending the basics up front would probably cut that roughly in half (that's our estimate), so it's the first thing we'd optimise.

*[Next slide]*

---

### Slide 6 · What each team gets

Every feature in this solution exists because one of you asked for it, so let me go team by team.

**Marketing** gets feedback before they submit, not after a reviewer sends the draft back. Each problem names the exact rule it breaks and offers a rewrite they can apply with one click. If a required warning is missing, it can be added word for word from your own library. And it all happens inside the portal your writers already use, so there's no new tool to learn.

**Compliance** keeps full control. The rules live in your database. The list of restricted names is yours, and changes take effect straight away. And every check, including the ones that fail, is written by your own system into your audit log.

**Technology and Risk** get **your AI policy, enforced**. Bedrock only, applied by the gateway on every request. If anyone asks for a model outside your policy, it's refused, and the record shows exactly what ran. If the main model is unavailable, the next approved model takes over, still on Bedrock. And there are no AI passwords stored anywhere in the application, because it signs in using short-lived credentials that expire on their own.

**Finance** gets **AI spend in your books**. Every single check has a measured cost, not an estimate, and your own system writes it into your audit log, linked to the campaign in your database. So you can answer "what did AI cost on this campaign?" from your own records, not from a vendor's dashboard.

*[Next slide]*

---

### Slide 7 · Why Vercel

When your Compliance team asks "can we catch these problems earlier?", there are really three options on the table today. This slide puts ours next to them, and each row is one of your requirements.

The first option is **what you do today: human review only**. Your reviewers catch the subtle things, but days later. The second is **keyword lists in your content system**. They're quick, but they only match exact words, so "you can't lose" slips past a list that says "guaranteed". And the list is a copy of your rules that goes out of date the moment Compliance changes something. The third is **a general AI writing assistant**. It's clever, but it checks against **its own** idea of compliant, not your library. It sees the draft exactly as written, client names and all. The vendor decides where the AI runs. The record sits in the vendor's logs. And it's yet another tool for writers to open.

Our pre-check is the only option that ticks **every row**. It catches the subtle things **in seconds**. It checks against **your** rules, read live through your API. Restricted information is covered up **inside your API** before any AI sees it. The AI only runs on **providers you've approved**: Bedrock only, enforced by the gateway. Every check lands on **your** record. And writers stay in the portal they already use.

Why is that a **setting rather than a project**? Because each of those controls is something Vercel already provides. The AI Gateway gives you the provider policy, the cost of every request, and no AI password to store. The AI SDK handles the fiddly AI plumbing, like calling tools and checking the shape of answers, in a few lines. And it all runs inside the portal you already have on Vercel. If your team asks "couldn't we build this ourselves?", the honest answer is yes, and your data stays in AWS either way. The question is who builds and runs all of those pieces, and how quickly you'd have them.

Now, let me be precise about Bedrock, because it matters for your AWS commitment. In today's prototype, every request does go through Amazon Bedrock, but it runs on **Vercel's own Bedrock account**, not yours. In the pilot, we plug in **your** Bedrock login. From then on, the usage is billed to **your AWS account**, with **no markup** on the AI costs, and it counts toward your AWS commitment. You can even tell the system **never** to fall back to Vercel's account, so every request stays on yours, for a small fee of about twenty cents per thousand requests.

There's one trade-off you should know about. We set Bedrock as **the only** provider, not just the first choice, and the gateway enforces it. We tested it: when we asked for Google's Gemini, which Bedrock doesn't offer, the gateway **refused** it and ran the approved Claude model on Bedrock instead. The cost is that there's no switching to another provider. If Bedrock itself goes down, the pre-check **stops safely**, the failure is recorded, and drafts go to your reviewers exactly as they do today. You lose some convenience, **not compliance**. If you'd rather keep running during a Bedrock problem, "Bedrock preferred" is a single setting away. It's a choice between **where** the AI runs and **how resilient** it is, and it's your call. In production we'd lock your policy in at the account level, so no application could ever get around it.

*[Next slide]*

---

### Slide 8 · Built with your Risk team in the room

I'd rather you hear the gaps from me today than find them in your security review. So here's what's already proven, and what we'd strengthen together in the pilot.

**Here's what's proven today.** Your AI policy holds: Bedrock only is enforced by the gateway, and a model outside it is refused and recorded. Restricted information is covered up inside your API before the AI sees anything. Vercel has no access to your database, and any call without the right key is **blocked**. Every check is recorded, **including the ones that fail**, because a record that only keeps the successes isn't much of a record. And the AI doesn't get the final word. Code double-checks every answer: if the AI mentions a rule that isn't in your library, it's removed; the pass or fail result is worked out from the problems it found, so it can't contradict itself; and if it never loaded your rules at all, the check **fails safely**.

**Here's what we'd strengthen together in the pilot.** The prototype uses a shared password between the portal and your API. That's fine for a demo, but not for production. We'd replace it with **short-lived credentials** that your own AWS security system checks, so there's no long-lived password to manage. We'd connect your Bedrock account and lock your AI policy in for the whole account. We'd add smarter detection to catch reworded client names, running **in your cloud**. We'd lock the audit log so it can **only be added to**, never changed. And we'd add single sign-on, usage limits and spending budgets.

A word on the audit record itself. We store a **digital fingerprint** of the original draft, which proves exactly what was checked, together with the covered-up version the AI saw. We deliberately don't store the full original, so we never create a second copy of sensitive information.

There's one limit I want to be clear about. The code checks catch the AI being **inconsistent**, but they can't catch the AI **missing** something. If it overlooks a problem, nothing will notice. That's exactly why this is a **pre-check** that helps writers, not a replacement for your reviewers, and why the pilot measures how often it misses things.

On networking, Vercel offers a range of ways to connect privately to your AWS, from fixed internet addresses you can approve, all the way to a fully private dedicated network. The strongest of those are Enterprise features, so we'd cover that in the commercial conversation.

And to answer a question you might be thinking: **restricted values never leave your AWS**. The covered-up draft does pass through Vercel to the AI model. So we only use AI models that **keep no data and don't learn from it**. And once your Bedrock account is connected, the AI runs on your own AWS account.

*[Next slide]*

---

### Slide 9 · What you're about to see

You're about to see five things, and each one answers one of the non-negotiables you gave us. First, a draft goes in and results come out, and you'll watch it cross into your API in real time. Second, a draft that fails gets fixed in a couple of clicks. Third, a draft that names a confidential client, and exactly what the AI received. Compliance, that's the one I'd ask you to watch most closely. Fourth, your side of the boundary. And fifth, I'll ask for an AI model **outside your policy**. The gateway refuses it, and the record shows what ran.

*[Switch to the browser.]*

---

## Part 2 · See it

### Slide 10 · Live demo

What you're looking at is a working prototype, running live on the internet. There are two views. The **portal** is what your writers would see, running on Vercel. The **console** is what **you** would see, from inside your own boundary.

Across the top of the portal are four example drafts, each linked to a Workfront request. On the right is what we call the **live trace**. Blue is Vercel, orange is your cloud, and the dotted line between them is your boundary. Every time something crosses that line, you'll see it happen, along with how long it took.

*[Talk over the trace while each check runs. It takes 5 to 15 seconds. Don't wait in silence.]*

#### Step 1 · Clean email

*[Click 01 Clean email.]*

Let's start with a quarterly email to investors that should pass. Watch the trace on the right. First, your API checks the draft against your restricted list, and there's nothing to cover up. Now the AI starts, and asks your API for the Workfront request: it's an email, for retail investors.

Then it asks your API for the rules for email. There are seven: six that apply everywhere, plus one just for email. And now your API records the result. It **passes**, with no problems found. The important thing is that the AI didn't guess your rules. It **read them from your library**, through a door you control.

#### Step 2 · Guaranteed returns

*[Click 02 Guaranteed returns.]*

Now a LinkedIn post that promises "guaranteed returns of 7% a year" and calls the fund "a risk-free way to put your cash to work". I suspect you've seen this one before. It **fails**, with several serious problems. Each one names your rule, quotes the exact words, and suggests a compliant rewrite, for example "aims to deliver returns of 7% a year, although this is not guaranteed."

*[Click a flag.]* If I click a problem, the draft jumps straight to it. The AI also noticed what's **missing**: the warning that capital is at risk, and the link to full disclosures. Those can be added word for word from your library.

*[Click Apply fixes, then Re-run.]* Let me apply the fixes and check it again. It **passes**. Your writer has fixed it in seconds, **before** it ever reached a reviewer. That's the real change for your team: instead of a red light three days later, they get a rewrite right now.

#### Step 3 · The confidential client

*[Click 04. Slow down; this is the key moment.]*

Now the one that matters most to Compliance. This newsletter announces a new client win. It names a confidential client, Halvorsen Pension Trust, and quotes an embargoed return of 11.2 percent. Both of those are on your restricted list.

Look at the very first step in the trace. **Before anything left your cloud**, your API covered up two things: the client's name and the unreleased figure. Now look at the next step, where the AI asks for the Workfront record. Your API removed two more pieces of information before answering: the client name and the unreleased performance. That's a second, separate safeguard enforcing the same rule.

*[Click the "Model's view" tab.]* This tab is called **Model's view**, and it shows **exactly** what the AI received, word for word. Those black bars are your client and your figure. **The AI never saw them.** Your system matched them against your list, covered them up, and kept no way to reverse it. The original is still safe in the writer's own draft.

And yet the AI still caught the problem. It can see that a confidential client was mentioned without permission, without ever knowing who it was. Notice there's no one-click fix on these particular problems. The AI never saw the real words, so it can't safely rewrite them, and a person makes those edits. That's exactly how it should behave. Is that the level of control you'd need?

*[Pause for an answer. If you hear a "but", note it and come back to it in Q&A.]*

#### Step 4 · Your side

*[Switch to the Console tab.]*

This is **your** view, from inside your boundary. At the bottom is every check I've just run: the result, the AI model, **Amazon Bedrock** as the provider, how many items were covered up, and what each one cost. It updates every few seconds.

On the right is your restricted list, the one your Compliance team would own. Notice that even this page only shows the field names and **how many** restricted terms there are. Never the actual values.

*[Click "forge a record".]* Now, this button pretends to be anyone on the internet trying to add a fake record to your audit log, without a key. It's **blocked**. The boundary held. And the tile at the top says it plainly: "Portal database access: **None**."

#### Step 5 · Your AI policy, enforced

*[Back to the portal. Point at "Northbridge AI policy · enforced by AI Gateway", set to Bedrock only. Run 02 again, then scroll down to Governance.]*

Above the draft is **your AI policy**, and it's set to **Bedrock only**. Let's look at the governance panel for this check. Provider policy: Bedrock only, a hard rule. It ran on Claude Sonnet, through **Amazon Bedrock**, and cost about **two and a half cents**. Almost all the time is the AI thinking, not the trips to your API. And there's the audit number, the same one you just saw in your console.

*[Pick Gemini 3.5 Flash. Point at "Outside policy · gateway will refuse", then run.]* Now the test your Risk team would want to see. I'm asking for Google's Gemini, which Bedrock doesn't offer. The tile already warns me it's outside policy, but I'll run it anyway. Look at the routing: Gemini was **refused**, "not on Bedrock", and the approved Claude model on Bedrock did the check instead. And that refusal happened **in the gateway**, not in our screen. Even if our code asked for the wrong thing, your policy holds. **Enforced, not promised.**

*[Pick Sonnet, turn on "Simulate primary model outage", then run.]* Now let me take the main model offline, as if it were having an outage. The system moves to the next **approved** model, Claude Haiku, **still on Bedrock**, and the record shows **both** attempts.

*[Turn the outage off. Switch to the console.]* And here it is on **your** side: for each of those checks, the model that was asked for, the model that actually ran, where it ran, and what it cost. And for Finance, here's **AI spend by campaign**, worked out inside your own database. That's AI spend **in your books**, with nobody logging into Vercel.

*[Optional, technical room: switch the policy to "Bedrock preferred" and run Gemini again. It runs, on Google. That's the trade-off in one click. Switch back to Bedrock only.]*

*[Switch back to the deck.]*

---

## Part 3 · How we get there

### Slide 11 · What you just saw

Let's go back to what you told us at the start, and check it against what you've just seen.

You said restricted data must never reach an AI model, and you saw the black bars. **Check.** You said Vercel must not touch your database, and you saw there's no database login and that unauthorised calls are blocked. **Check.** You said every check must be on your record, and you saw the audit number appear in your console. **Check.**

You said AI can only run on approved providers, provably, and you saw the gateway refuse a model outside your policy and your audit record show what ran. **Check.** You said AI spend has to be in your own books, and you saw it by campaign in your own database. **Check.** And Marketing wanted writers to move faster, and you saw a draft go from fail to pass in two clicks. **Check.**

Is there anything on your list that we haven't shown you today?

*[If they name something, write it down and say: "Let's make that a goal for the pilot."]*

---

### Slide 12 · The economics

You'll notice I haven't shown you a return-on-investment figure yet. That's on purpose, because any number I brought would be a guess about your business. So let's work it out together, using **your** numbers.

*[Type in their numbers: drafts per month, percent sent back, hours lost per send-back, and hourly cost.]*

Here's how the calculator works. Take the number of drafts each month, multiply by the share that come back for predictable mistakes, and then by the share the pre-check would catch first. That gives the number of send-backs you avoid. Multiply that by the hours each one costs, and you have the time given back to your team, and what that time is worth. On the other side is the AI cost: the number of drafts, times how many checks a writer runs on each one, times the cost of a check.

With the example numbers on the screen (400 drafts, 30 percent sent back, 60 percent of those caught first, and three hours at 85 dollars each), that works out to about **$18,000 a month** of time given back, against about **$20** of AI cost.

The one number here that's **measured**, rather than estimated, is the AI cost: about **two and a half cents** a check on Sonnet, and about **a fifth of a cent** on Haiku. The biggest unknown is how many problems the pre-check would catch first. I won't guess that. **That's exactly what the pilot is designed to measure.**

We learned two other useful things along the way. **Cheaper isn't always faster**: Haiku was about twelve times cheaper, but no quicker, because it writes longer answers. And **the price per word doesn't tell you the price per task**: when we tried Google's Gemini Flash on the same draft, it cost about **twice** as much as Sonnet. That's why we measure the cost of every single check instead of estimating it.

We start with Sonnet, the stronger model, because in your world the expensive mistake is missing something subtle, like a guarantee that's only implied, not spending an extra two cents. If Haiku proves good enough in the pilot, switching is just a dropdown.

*[Next slide]*

---

### Slide 13 · The pilot

So here's what we're proposing. **Four weeks, one team, one channel.** We'd suggest starting with investor emails.

It runs in **shadow mode**. That means it works alongside your formal review, not instead of it. Writers can use the pre-check, and your reviewers carry on exactly as they do today. Nothing in your current process changes, so there's **no risk to your controls**. The trade-off is that during the pilot we **measure** the time savings rather than actually banking them. For a regulated firm, we think that's the right order: evidence first, then reliance.

This is also where we move from the prototype into your real environment. We set up the four connection points in **your** AWS, connect to your own security and login systems, plug in your Bedrock account, lock your AI policy in for the whole account, and put single sign-on in front of the portal.

We'd agree the success measures with you up front, so the decision at the end is based on evidence. We'd measure how many of your reviewers' send-backs the pre-check caught first; how many false alarms your writers are willing to accept; how long it takes to go from first draft to approval; the cost per approved piece; and **proof from the audit log that no restricted value ever reached the AI**.

From you, we'd need a pilot team, someone to own the API in AWS, someone in Compliance to own the rules, and three to six months of past review results, so we can measure against reality from day one. From us, you get the engineering, the AI layer and a weekly update on results.

There's one feature we've deliberately saved for later: a "send to formal review" step that waits for a reviewer's decision and records it. It's valuable, but adding it now would make the pilot bigger before we've proven the core.

*[Next slide]*

---

### Slide 14 · Next steps

Here's a plan to get to a decision in four weeks, with owners on both sides.

**This week**, you confirm the channel, the team and the owners, and we send over the API design and our security architecture, so your Risk team can start reviewing straight away. **In week one**, we hold the security review together, agree the success measures and record where you're starting from. At the same time, we set everything up in your AWS.

**In weeks two and three**, the pilot runs in shadow mode, and every week we show you what it caught, what it got wrong, and what it cost. **In week four**, we review the results against what we agreed, and decide together whether to roll it out to more channels.

The reason this plan can be so short is that the hardest questions, about data, control and the record, have already been answered, live, in this room. What the pilot proves is how it performs on **your** content, with **your** reviewers, in **your** environment.

*[Next slide]*

---

### Slide 15 · The ask

So here's our ask: **a four-week pilot**, on one channel, in shadow mode, running in your AWS.

**You get** faster approvals, consistent checks, AI spend in your books by campaign, and AI that only runs where you allow it. **You keep** your data, your restricted list, your audit record and your AWS spend, and Vercel can't reach your database even if it wanted to. **You risk** nothing in your current process, because the pilot runs alongside your reviewers, not instead of them.

So let me ask you directly: **what would you need to see to say yes to starting this week?**

*[Stop talking and wait for an answer. Then repeat back what they said, agree who owns the next step, and set a date before you leave the room.]*
