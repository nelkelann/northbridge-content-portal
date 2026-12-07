import { unauthorized } from "@/lib/auth";
import { db } from "@/lib/db";
import { redactRecord } from "@/lib/redact";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = unauthorized(req);
  if (denied) return denied;

  const { id } = await params;
  const sql = db();
  const rows = await sql`
    SELECT id, title, campaign, audience, channel, status, owner, client_name, unreleased_performance
    FROM workfront_requests WHERE id = ${id.toUpperCase()}
  `;
  if (rows.length === 0) return Response.json({ error: `request ${id} not found` }, { status: 404 });

  // Redaction happens here, inside the customer boundary, before the response is serialised.
  const { data, redactions } = await redactRecord("workfront_requests", rows[0]);
  return Response.json({ request: data, redactions });
}
