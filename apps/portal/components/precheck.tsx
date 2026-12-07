"use client";

import { useState } from "react";
import type { Governance } from "@/lib/precheck";
import { SAMPLES } from "@/lib/samples";
import type { Flag, PrecheckResult } from "@/lib/schema";

type Response = { result: PrecheckResult; governance: Governance };

const SEVERITY_STYLE: Record<Flag["severity"], string> = {
  high: "bg-red-100 text-red-800 ring-red-200",
  medium: "bg-amber-100 text-amber-800 ring-amber-200",
  low: "bg-slate-100 text-slate-700 ring-slate-200",
};

export function Precheck() {
  const [requestId, setRequestId] = useState(SAMPLES[0].requestId);
  const [draft, setDraft] = useState(SAMPLES[0].draft);
  const [active, setActive] = useState<string | null>(SAMPLES[0].key);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<Response | null>(null);

  async function run(id = requestId, text = draft) {
    setLoading(true);
    setError(null);
    setData(null);
    try {
      const res = await fetch("/api/precheck", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ requestId: id, draft: text }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? `Request failed (${res.status})`);
      setData(body);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }

  function pick(key: string) {
    const s = SAMPLES.find((x) => x.key === key)!;
    setActive(key);
    setRequestId(s.requestId);
    setDraft(s.draft);
    // DECISION: one click loads AND runs, so a reviewer gets a result without a second step.
    void run(s.requestId, s.draft);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <section className="space-y-4">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Try a canned draft</h2>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {SAMPLES.map((s) => (
              <button
                key={s.key}
                onClick={() => pick(s.key)}
                disabled={loading}
                className={`rounded-lg border px-3 py-2 text-left text-sm transition hover:border-indigo-400 disabled:opacity-50 ${
                  active === s.key ? "border-indigo-500 bg-indigo-50" : "border-slate-200 bg-white"
                }`}
              >
                <div className="font-medium">{s.label}</div>
                <div className="text-xs text-slate-500">{s.expectation}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <label className="block text-sm font-medium">
            Workfront request
            <select
              value={requestId}
              onChange={(e) => {
                setRequestId(e.target.value);
                setActive(null);
              }}
              className="mt-1 block w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm"
            >
              {SAMPLES.map((s) => (
                <option key={s.requestId} value={s.requestId}>
                  {s.requestId}
                </option>
              ))}
            </select>
          </label>
          <label className="mt-3 block text-sm font-medium">
            Draft (edit freely or paste your own)
            <textarea
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value);
                setActive(null);
              }}
              rows={14}
              maxLength={4000}
              className="mt-1 block w-full rounded-md border border-slate-300 p-2 font-mono text-xs leading-relaxed"
            />
          </label>
          <div className="mt-3 flex items-center justify-between">
            <span className="text-xs text-slate-400">{draft.length}/4000</span>
            <button
              onClick={() => run()}
              disabled={loading}
              className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {loading ? "Checking…" : "Run compliance pre-check"}
            </button>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        {loading && (
          <div className="animate-pulse rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
            Redacting at the boundary → fetching request context → loading approved language → reviewing…
          </div>
        )}
        {error && <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>}
        {!loading && !error && !data && (
          <div className="rounded-xl border border-dashed border-slate-300 p-6 text-sm text-slate-500">
            Pick a canned draft or run the one loaded. Results and the governance trace appear here.
          </div>
        )}
        {data && <Result result={data.result} />}
        {data && <GovernancePanel g={data.governance} />}
      </section>
    </div>
  );
}

function Result({ result }: { result: PrecheckResult }) {
  const pass = result.verdict === "pass";
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center gap-3">
        <span
          className={`rounded-full px-3 py-1 text-sm font-bold uppercase ${
            pass ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"
          }`}
        >
          {pass ? "Pass" : "Fail"}
        </span>
        <span className="text-sm text-slate-600">
          {result.flags.length} flag{result.flags.length === 1 ? "" : "s"}
        </span>
      </div>
      <p className="mt-3 text-sm">{result.summary}</p>
      <ul className="mt-4 space-y-3">
        {result.flags.map((f, i) => (
          <li key={i} className="rounded-lg border border-slate-200 p-3 text-sm">
            <div className="flex items-center gap-2">
              <span className={`rounded px-2 py-0.5 text-xs font-semibold uppercase ring-1 ${SEVERITY_STYLE[f.severity]}`}>
                {f.severity}
              </span>
              <code className="text-xs text-slate-600">{f.ruleId}</code>
            </div>
            <p className="mt-2 text-slate-700">{f.issue}</p>
            <div className="mt-2 grid gap-2 md:grid-cols-2">
              <div className="rounded bg-red-50 p-2">
                <div className="text-[10px] font-semibold uppercase text-red-700">Excerpt</div>
                <div className="font-mono text-xs">{f.excerpt}</div>
              </div>
              <div className="rounded bg-emerald-50 p-2">
                <div className="text-[10px] font-semibold uppercase text-emerald-700">Suggested rewrite</div>
                <div className="font-mono text-xs">{f.suggestedRewrite}</div>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function GovernancePanel({ g }: { g: Governance }) {
  const fmt = (n: number | null) => (n == null ? "n/a" : n.toLocaleString());
  return (
    <aside className="rounded-xl border border-slate-800 bg-slate-900 p-4 text-sm text-slate-100 shadow-sm">
      <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-400">Governance</h3>
      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
        <Row k="Model requested" v={g.modelRequested} />
        <Row k="Model used" v={[g.modelUsed ?? "n/a", g.provider && `via ${g.provider}`].filter(Boolean).join(" ")} />
        <Row k="Fallback order" v={g.fallbackModels.join(" → ") || "none"} />
        <Row k="Latency (total / model)" v={`${fmt(g.latencyMs)} ms / ${fmt(g.modelLatencyMs)} ms`} />
        <Row k="Tokens (in / out)" v={`${fmt(g.inputTokens)} / ${fmt(g.outputTokens)}`} />
        <Row k="Steps" v={String(g.steps)} />
        <Row
          k="Audit log"
          v={g.auditId != null ? `written · audit_log #${g.auditId}` : `FAILED: ${g.auditError}`}
          warn={g.auditId == null}
        />
      </dl>

      <h4 className="mt-4 text-xs font-semibold uppercase text-slate-400">Tool calls (portal → Northbridge API)</h4>
      <ol className="mt-1 space-y-1 font-mono text-xs">
        {g.toolCalls.length === 0 && <li className="text-amber-300">none</li>}
        {g.toolCalls.map((t, i) => (
          <li key={i} className={t.ok ? "" : "text-red-300"}>
            {i + 1}. {t.name}({JSON.stringify(t.input)}) · {t.durationMs} ms
            <div className="pl-4 text-slate-400">{t.summary}</div>
          </li>
        ))}
      </ol>

      <h4 className="mt-4 text-xs font-semibold uppercase text-slate-400">Redacted before reaching the model</h4>
      {g.redactions.length === 0 ? (
        <p className="mt-1 text-xs text-slate-400">Nothing restricted in this run.</p>
      ) : (
        <ul className="mt-1 space-y-1 text-xs">
          {g.redactions.map((r, i) => (
            <li key={i}>
              <span className="rounded bg-amber-400/20 px-1.5 py-0.5 font-mono text-amber-200">
                {r.scope === "field" ? r.target : `term:${r.target}`}
              </span>{" "}
              <span className="text-slate-400">
                {r.stage} · {r.classification} · {r.reason}
              </span>
            </li>
          ))}
        </ul>
      )}

      {g.guardrails.length > 0 && (
        <>
          <h4 className="mt-4 text-xs font-semibold uppercase text-slate-400">Guardrail corrections</h4>
          <ul className="mt-1 list-disc pl-4 text-xs text-amber-200">
            {g.guardrails.map((m, i) => (
              <li key={i}>{m}</li>
            ))}
          </ul>
        </>
      )}

      <details className="mt-4 text-xs">
        <summary className="cursor-pointer text-slate-400">Exact draft text the model saw</summary>
        <pre className="mt-2 whitespace-pre-wrap rounded bg-slate-800 p-2 text-slate-200">{g.redactedDraft}</pre>
      </details>
    </aside>
  );
}

function Row({ k, v, warn }: { k: string; v: string; warn?: boolean }) {
  return (
    <>
      <dt className="text-slate-400">{k}</dt>
      <dd className={`break-words font-mono ${warn ? "text-red-300" : ""}`}>{v}</dd>
    </>
  );
}
