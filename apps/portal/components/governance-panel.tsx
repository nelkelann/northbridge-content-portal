"use client";

import { ArrowRight, CheckCircle2, Clock, Coins, Cpu, FileLock2, Lock, Receipt, Route, ShieldCheck, Tag, XCircle } from "lucide-react";
import { useState } from "react";
import { type Governance, type Span, STAGE_META } from "@/lib/events";
import { MODEL_OPTIONS } from "@/lib/models";

const short = (id: string | null) => MODEL_OPTIONS.find((m) => m.id === id)?.label ?? id ?? "n/a";
export const dur = (ms: number) => (ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`);
const usd = (n: number) => (n < 0.01 ? `$${n.toFixed(4)}` : `$${n.toFixed(3)}`);

export function GovernancePanel({ g }: { g: Governance }) {
  const fellBack = g.modelUsed != null && g.modelUsed !== g.modelRequested;
  return (
    <section className="rise rounded-2xl border border-white/10 bg-slate-900 p-5 shadow-2xl shadow-black/40">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
          <ShieldCheck className="size-4 text-sky-300" aria-hidden /> Governance · this run
        </h2>
        <span className="text-[11px] text-slate-500">Everything here is also in Northbridge&apos;s audit_log, so Finance and Compliance see the same record.</span>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Tile icon={Cpu} label="Model served">
          <div className="text-lg font-semibold text-white">{short(g.modelUsed)}</div>
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-400">
            via <ProviderBadge p={g.provider} />
            {fellBack && <span className="rounded bg-amber-300/10 px-1.5 py-0.5 text-[11px] text-amber-200 ring-1 ring-amber-300/30">fallback</span>}
          </div>
          {fellBack && (
            <div className="mt-1 text-[11px] text-slate-500">
              requested {short(g.modelRequested)}
              {g.simulatedOutage ? " (simulated outage)" : g.policyBlocked.length ? " (refused: outside policy)" : ""}
            </div>
          )}
        </Tile>
        <Tile icon={Coins} label="Cost of this check">
          <div className="text-lg font-semibold text-white">{g.cost ? usd(g.cost.totalUsd) : "n/a"}</div>
          {g.cost && (
            <div className="mt-1 text-xs text-slate-400">
              inference {usd(g.cost.inferenceUsd)} · reporting tags {usd(g.cost.reportingUsd)}
            </div>
          )}
          <div className="mt-1 font-mono text-[11px] text-slate-500">
            {g.inputTokens?.toLocaleString() ?? "?"} in · {g.outputTokens?.toLocaleString() ?? "?"} out tokens
          </div>
        </Tile>
        <Tile icon={Clock} label="Time">
          <div className="text-lg font-semibold text-white">{(g.latencyMs / 1000).toFixed(1)} s</div>
          <div className="mt-1 text-xs text-slate-400">
            model loop {(g.modelLatencyMs / 1000).toFixed(1)} s · {g.steps} steps
          </div>
        </Tile>
        <Tile icon={Receipt} label="Audit receipt">
          {g.auditId != null ? (
            <>
              <div className="text-lg font-semibold text-white">audit_log #{g.auditId}</div>
              <div className="mt-1 font-mono text-[11px] text-slate-500" title={g.draftSha256}>
                sha256 {g.draftSha256.slice(0, 16)}…
              </div>
              <div className="text-[11px] text-slate-500">written by the Northbridge API</div>
            </>
          ) : (
            <div className="text-sm text-rose-300">Audit write failed: {g.auditError}</div>
          )}
        </Tile>
      </div>

      <div className="mt-3 grid gap-3 xl:grid-cols-2">
        <Box icon={Route} title="Routing through AI Gateway">
          <ol className="flex flex-wrap items-center gap-1.5">
            {g.attempts.map((a, i) => (
              <li key={i} className="flex items-center gap-1.5">
                {i > 0 && <ArrowRight className="size-3.5 text-slate-600" aria-hidden />}
                <span
                  className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs ring-1 ${
                    a.ok ? "bg-emerald-400/10 text-emerald-100 ring-emerald-400/30" : "bg-rose-500/10 text-rose-200 ring-rose-400/30"
                  }`}
                >
                  {a.ok ? <CheckCircle2 className="size-3" aria-hidden /> : <XCircle className="size-3" aria-hidden />}
                  <span className={a.ok ? "" : "line-through decoration-rose-300/60"}>{short(a.model)}</span>
                  {a.provider && <span className="text-slate-400">@ {a.provider}</span>}
                  {!a.ok && g.policyBlocked.includes(a.model) && <span className="text-[10px] text-amber-200">not on Bedrock · refused</span>}
                </span>
              </li>
            ))}
          </ol>
          {g.routeChanged && <p className="mt-2 text-[11px] text-amber-200">Later steps took a different route; see Gateway logs.</p>}
          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
            <dt className="text-slate-500">Provider policy</dt>
            <dd className="text-slate-300">
              {g.providerPolicy === "bedrock-only" ? (
                <>
                  <span className="font-semibold text-orange-100">Bedrock only</span>{" "}
                  <span className="font-mono text-[11px] text-slate-500">only: [bedrock] · hard filter</span>
                </>
              ) : (
                <>
                  <span className="font-semibold">Bedrock preferred</span>{" "}
                  <span className="font-mono text-[11px] text-slate-500">order: {g.providerOrder?.join(" → ")}</span>
                </>
              )}
            </dd>
            <dt className="text-slate-500">Fallback models</dt>
            <dd className="font-mono text-slate-300">{g.fallbackModels.map(short).join(" → ")}</dd>
            <dt className="text-slate-500">Cost tags</dt>
            <dd className="flex flex-wrap gap-1">
              {g.tags.map((t) => (
                <span key={t} className="inline-flex items-center gap-1 rounded bg-white/5 px-1.5 font-mono text-[11px] text-slate-300 ring-1 ring-white/10">
                  <Tag className="size-2.5" aria-hidden />
                  {t}
                </span>
              ))}
            </dd>
            <dt className="text-slate-500">Generations</dt>
            <dd className="truncate font-mono text-[11px] text-slate-500" title={g.generationIds.join("\n")}>
              {g.generationIds.length} × {g.generationIds[0] ?? ""}…
            </dd>
          </dl>
        </Box>

        <Box icon={Clock} title="Where the time went">
          <Waterfall spans={g.spans} total={g.latencyMs} />
        </Box>
      </div>

      <div className="mt-3 grid gap-3 xl:grid-cols-2">
        <Box icon={FileLock2} title="Withheld at the boundary (never reached the model)">
          {g.redactions.length === 0 ? (
            <p className="text-xs text-slate-500">Nothing restricted in this run.</p>
          ) : (
            <ul className="space-y-1.5">
              {g.redactions.map((r, i) => (
                <li key={i} className="flex items-start gap-2 text-xs">
                  <span className="inline-flex shrink-0 items-center gap-1 rounded bg-black px-1.5 py-0.5 font-mono text-[11px] text-slate-200 ring-1 ring-white/15">
                    <Lock className="size-2.5" aria-hidden />
                    {r.target}
                  </span>
                  <span className="text-slate-400">
                    <span className="text-slate-300">{r.stage}</span> · {r.classification} · {r.reason}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Box>
        <Box icon={ShieldCheck} title="Guardrails (code checks on the model output)">
          {g.guardrails.length === 0 ? (
            <p className="text-xs text-slate-400">
              <CheckCircle2 className="mr-1 inline size-3.5 text-emerald-300" aria-hidden />
              Model output matched the contract: rule IDs exist, verdict consistent with severities, rules library loaded.
            </p>
          ) : (
            <ul className="list-disc space-y-1 pl-4 text-xs text-amber-200">
              {g.guardrails.map((m, i) => (
                <li key={i}>{m}</li>
              ))}
            </ul>
          )}
        </Box>
      </div>
    </section>
  );
}

function Tile({ icon: Icon, label, children }: { icon: typeof Cpu; label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
      <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-widest text-slate-500">
        <Icon className="size-3.5" aria-hidden /> {label}
      </div>
      {children}
    </div>
  );
}

function Box({ icon: Icon, title, children }: { icon: typeof Cpu; title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
      <h3 className="mb-3 flex items-center gap-1.5 text-xs font-semibold text-slate-200">
        <Icon className="size-3.5 text-slate-400" aria-hidden /> {title}
      </h3>
      {children}
    </div>
  );
}

function ProviderBadge({ p }: { p: string | null }) {
  const aws = p === "bedrock";
  return (
    <span className={`rounded px-1.5 py-0.5 font-mono text-[11px] ring-1 ${aws ? "bg-northbridge/15 text-orange-100 ring-northbridge/40" : "bg-white/5 text-slate-200 ring-white/15"}`}>
      {aws ? "Amazon Bedrock" : (p ?? "unknown")}
    </span>
  );
}

/**
 * Trace waterfall: one row per hop, positioned by start offset. Colour encodes which side of the
 * boundary did the work (validated pair on this surface); the legend and the label column carry
 * identity too, so colour is never the only channel. Durations sit in a text column (table view).
 */
function Waterfall({ spans, total }: { spans: Span[]; total: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(total, 1);
  return (
    <div>
      <div className="mb-2 flex gap-4 text-[11px] text-slate-400">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-3 rounded-[3px] bg-vercel" /> Vercel (AI orchestration)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-3 rounded-[3px] bg-northbridge" /> Northbridge API
        </span>
      </div>
      <ul className="space-y-1">
        {spans.map((s, i) => {
          const meta = STAGE_META[s.stage];
          const left = (s.startMs / max) * 100;
          const width = Math.max((s.durationMs / max) * 100, 0.8);
          return (
            <li
              key={i}
              className="grid grid-cols-[132px_1fr_56px] items-center gap-2 text-xs"
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
            >
              <span className={`truncate ${hover === i ? "text-white" : "text-slate-300"}`}>{meta.label}</span>
              <span className="relative h-6">
                <span className="absolute inset-y-[11px] left-0 right-0 bg-white/5" aria-hidden />
                <span
                  className={`absolute top-[7px] h-2.5 rounded-[4px] transition-opacity ${meta.side === "vercel" ? "bg-vercel" : "bg-northbridge"} ${
                    hover != null && hover !== i ? "opacity-40" : ""
                  }`}
                  style={{ left: `${left}%`, width: `${width}%` }}
                />
                {hover === i && (
                  <span
                    className="absolute bottom-full z-20 mb-1 whitespace-nowrap rounded-md bg-black/90 px-2 py-1 text-[11px] text-slate-200 shadow-lg ring-1 ring-white/15"
                    style={{ left: `${Math.min(left, 60)}%` }}
                  >
                    <span className="font-semibold">{meta.label}</span> · {meta.endpoint}
                    <br />
                    starts +{dur(s.startMs)} · takes {dur(s.durationMs)}{s.ok ? "" : " · failed"}
                  </span>
                )}
              </span>
              <span className="text-right font-mono text-slate-400">{dur(s.durationMs)}</span>
            </li>
          );
        })}
      </ul>
      <div className="mt-1 grid grid-cols-[132px_1fr_56px] gap-2 font-mono text-[10px] text-slate-600">
        <span />
        <span className="flex justify-between">
          <span>0</span>
          <span>{dur(Math.round(max / 2))}</span>
          <span>{dur(max)}</span>
        </span>
        <span />
      </div>
    </div>
  );
}
