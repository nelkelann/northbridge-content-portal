import { neon } from "@neondatabase/serverless";

// DECISION: Neon's HTTP driver instead of a pooled TCP client. Each route is a
// short-lived serverless invocation doing one or two queries, so one-shot HTTP
// queries avoid connection-pool exhaustion with no pool to manage. In the real
// AWS design this would be RDS Proxy or similar behind the customer's API.
export function db() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  return neon(url);
}
