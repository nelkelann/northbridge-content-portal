# Decisions log

Running log of deliberate choices, newest at the bottom. Code-level decisions are
also marked inline with `DECISION:` comments.

## 1. Monorepo with pnpm workspaces, two Next.js apps
- `apps/portal` (Vercel-owned: presentation, orchestration, AI) and
  `apps/northbridge-api` (stand-in for the customer's AWS-hosted API layer).
- The API layer is Next.js route handlers rather than Hono so both apps share
  one toolchain and deploy with zero config. In the real design it would be
  API Gateway + Lambda (or similar) inside Northbridge's AWS account; only the
  HTTP contract matters to the portal.
- pnpm workspaces so Vercel can skip builds for unaffected projects.

## 2. TypeScript 5.9, not 7.x
- `typescript@latest` is 7.x at time of writing; Next.js 16 type-checking is
  proven on 5.x. Not worth the risk for a demo. Revisit later.

## 3. Install scripts for `ai` left unapproved
- pnpm 12 held back install scripts for `ai` (and its `skills` dependency).
  The SDK runs without them, so they stay off (smaller supply-chain surface).
