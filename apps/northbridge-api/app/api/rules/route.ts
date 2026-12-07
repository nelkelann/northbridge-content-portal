import { unauthorized } from "@/lib/auth";
import { db } from "@/lib/db";

const CHANNELS = new Set(["email", "social", "web"]);

export async function GET(req: Request) {
  const denied = unauthorized(req);
  if (denied) return denied;

  const channel = new URL(req.url).searchParams.get("channel")?.toLowerCase() ?? "";
  if (!CHANNELS.has(channel)) {
    return Response.json({ error: "channel must be one of email, social, web" }, { status: 400 });
  }
  const sql = db();
  const rules = await sql`
    SELECT id, channel, category, severity, rule, required_text, approved_alternative
    FROM approved_language_rules
    WHERE channel IN ('all', ${channel})
    ORDER BY id
  `;
  return Response.json({ channel, rules, redactions: [] });
}
