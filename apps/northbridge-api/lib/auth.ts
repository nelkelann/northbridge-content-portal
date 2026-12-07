import { timingSafeEqual } from "node:crypto";

// DECISION: a static shared bearer token is the simplest thing that proves the
// boundary is authenticated. The production design would use short-lived,
// audience-scoped tokens (e.g. Vercel OIDC federated into AWS IAM, or mTLS via
// Vercel Secure Compute) instead of a long-lived shared secret. See README.
export function unauthorized(req: Request): Response | null {
  const expected = process.env.NORTHBRIDGE_API_TOKEN;
  if (!expected) {
    return Response.json({ error: "API token not configured" }, { status: 500 });
  }
  const header = req.headers.get("authorization") ?? "";
  const presented = header.startsWith("Bearer ") ? header.slice(7) : "";
  const a = Buffer.from(presented);
  const b = Buffer.from(expected);
  // DECISION: constant-time compare so the token can't be guessed byte by byte from response timing.
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  return null;
}
