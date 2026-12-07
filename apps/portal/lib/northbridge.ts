import "server-only";

// Server-only client for the Northbridge API layer. The browser never sees the
// API URL or token: it talks to the portal, the portal talks to the API.

export type Redaction = { scope: "field" | "term"; target: string; classification: string; reason: string };

function config() {
  const baseUrl = process.env.NORTHBRIDGE_API_URL;
  const token = process.env.NORTHBRIDGE_API_TOKEN;
  if (!baseUrl || !token) throw new Error("NORTHBRIDGE_API_URL and NORTHBRIDGE_API_TOKEN must be set");
  return { baseUrl: baseUrl.replace(/\/$/, ""), token };
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const { baseUrl, token } = config();
  const res = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json", ...init?.headers },
    cache: "no-store",
    // DECISION: hard timeout on every boundary call so a slow customer API fails the run cleanly instead of hanging the function.
    signal: AbortSignal.timeout(8_000),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Northbridge API ${path} -> ${res.status}: ${body.error ?? "unknown error"}`);
  return body as T;
}

export const northbridge = {
  getRequest: (id: string) =>
    call<{ request: Record<string, unknown>; redactions: Redaction[] }>(`/api/requests/${encodeURIComponent(id)}`),
  getRules: (channel: string) =>
    call<{ channel: string; rules: Array<{ id: string } & Record<string, unknown>>; redactions: Redaction[] }>(
      `/api/rules?channel=${encodeURIComponent(channel)}`,
    ),
  redact: (text: string) =>
    call<{ text: string; redactions: Redaction[] }>(`/api/redact`, { method: "POST", body: JSON.stringify({ text }) }),
  writeAudit: (entry: Record<string, unknown>) =>
    call<{ auditId: number; createdAt: string }>(`/api/audit`, { method: "POST", body: JSON.stringify(entry) }),
};
