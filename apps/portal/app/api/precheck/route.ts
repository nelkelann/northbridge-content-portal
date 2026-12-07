import type { PrecheckEvent } from "@/lib/events";
import { runPrecheck } from "@/lib/precheck";
import { requestSchema } from "@/lib/schema";

// Tool loop + structured output typically takes 5-15s; give it headroom.
export const maxDuration = 60;

export async function POST(req: Request) {
  const parsed = requestSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues.map((i) => i.message).join("; ") }, { status: 400 });
  }
  const { requestId, draft, model, routeViaBedrock, simulateOutage } = parsed.data;
  const encoder = new TextEncoder();

  // DECISION: stream progress as NDJSON so the UI shows each boundary hop as it
  // happens. Validation errors above stay plain JSON 400s; runtime failures
  // arrive as an in-stream { type: "error" } event.
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const emit = (e: PrecheckEvent) => controller.enqueue(encoder.encode(JSON.stringify(e) + "\n"));
      try {
        const out = await runPrecheck(requestId, draft, emit, { model, routeViaBedrock, simulateOutage });
        emit({ type: "result", ...out });
      } catch (err) {
        console.error("precheck failed", err);
        emit({ type: "error", message: `Pre-check failed: ${err instanceof Error ? err.message : "unknown error"}` });
      } finally {
        controller.close();
      }
    },
  });
  return new Response(stream, {
    headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store" },
  });
}
