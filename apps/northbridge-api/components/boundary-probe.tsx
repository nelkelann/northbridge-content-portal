"use client";

import { KeyRound, Loader2, Send } from "lucide-react";
import { useState } from "react";

// Lets a reviewer prove the boundary is closed: call a data endpoint from the browser without the token.
const PROBES = [
  { label: "GET /api/requests/WF-10424", path: "/api/requests/WF-10424", init: {} },
  { label: "GET /api/rules?channel=email", path: "/api/rules?channel=email", init: {} },
  {
    label: "POST /api/audit (forge a record)",
    path: "/api/audit",
    init: { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ requestId: "WF-10421", draftSha256: "x", verdict: "pass" }) },
  },
] as const;

export function BoundaryProbe() {
  const [out, setOut] = useState<{ label: string; status: number; body: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  async function probe(p: (typeof PROBES)[number]) {
    setBusy(p.label);
    try {
      const res = await fetch(p.path, p.init as RequestInit);
      setOut({ label: p.label, status: res.status, body: await res.text() });
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="rounded-2xl border border-white/10 bg-stone-900/60 p-5 shadow-2xl shadow-black/40 backdrop-blur">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
        <KeyRound className="size-4 text-orange-300" aria-hidden /> Try the boundary without a token
      </h2>
      <p className="mt-1 text-[11px] text-stone-500">These calls come from your browser with no bearer token, like anyone on the internet.</p>
      <div className="mt-3 space-y-1.5">
        {PROBES.map((p) => (
          <button
            key={p.label}
            onClick={() => probe(p)}
            disabled={busy != null}
            className="flex w-full items-center gap-2 rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-left font-mono text-xs text-stone-200 transition hover:border-white/20 hover:bg-white/[0.05] disabled:opacity-60"
          >
            {busy === p.label ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : <Send className="size-3.5 text-stone-500" aria-hidden />}
            {p.label}
          </button>
        ))}
      </div>
      {out && (
        <div className="mt-3 rounded-lg bg-black/60 p-3 font-mono text-xs ring-1 ring-white/10">
          <div className={out.status === 401 ? "text-emerald-300" : "text-rose-300"}>
            {out.status} {out.status === 401 ? "Unauthorized: boundary held" : "unexpected"}
          </div>
          <div className="mt-1 text-stone-400">{out.body}</div>
        </div>
      )}
    </section>
  );
}
