import { unauthorized } from "@/lib/auth";
import { redactText } from "@/lib/redact";

const MAX_LEN = 10_000;

export async function POST(req: Request) {
  const denied = unauthorized(req);
  if (denied) return denied;

  const body = await req.json().catch(() => null);
  if (!body || typeof body.text !== "string" || body.text.length > MAX_LEN) {
    return Response.json({ error: `body must be { text: string } up to ${MAX_LEN} chars` }, { status: 400 });
  }
  const { text, redactions } = await redactText(body.text);
  return Response.json({ text, redactions });
}
