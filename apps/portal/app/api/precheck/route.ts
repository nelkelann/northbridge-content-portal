import { runPrecheck } from "@/lib/precheck";
import { requestSchema } from "@/lib/schema";

// Tool loop + structured output typically takes 5-20s; give it headroom.
export const maxDuration = 60;

export async function POST(req: Request) {
  const parsed = requestSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues.map((i) => i.message).join("; ") }, { status: 400 });
  }
  try {
    return Response.json(await runPrecheck(parsed.data.requestId, parsed.data.draft));
  } catch (err) {
    console.error("precheck failed", err);
    const message = err instanceof Error ? err.message : "Unknown error";
    return Response.json({ error: `Pre-check failed: ${message}` }, { status: 502 });
  }
}
