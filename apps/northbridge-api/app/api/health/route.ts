// Unauthenticated liveness check only: no data.
export function GET() {
  return Response.json({ ok: true, service: "northbridge-api" });
}
