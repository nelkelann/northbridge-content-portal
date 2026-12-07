"use client";

import { CheckCircle2, Circle, KeyRound, Loader2, Lock, XCircle } from "lucide-react";
import { type Redaction, type Stage, STAGE_META } from "@/lib/events";
import { dur } from "./governance-panel";
import type { Phase } from "./precheck-app";

export type StageState = {
  status: "idle" | "running" | "done" | "error";
  durationMs?: number;
  detail?: string;
  redactions?: Redaction[];
};

// Chronological order of hops; the two tools run inside the model loop.
const ORDER: Stage[] = ["redact", "model", "getRequestContext", "getApprovedLanguage", "audit"];
const NESTED = new Set<Stage>(["getRequestContext", "getApprovedLanguage"]);

export function BoundaryTrace({ phase, stages }: { phase: Phase; stages: Record<Stage, StageState> }) {
  const idle = phase === "idle";
  return (
    <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-5 shadow-2xl shadow-black/40 backdrop-blur">
      <div className="flex items-baseline justify-between">
        <h2 className="text-sm font-semibold text-white">Live boundary trace</h2>
        <span className="text-[11px] text-slate-500">{idle ? "waiting for a run" : phase === "running" ? "streaming…" : "complete"}</span>
      </div>

      <div className="mt-4 grid grid-cols-[1fr_36px_1fr] items-center gap-y-2 text-[11px] font-semibold uppercase tracking-widest">
        <div className="flex items-center gap-1.5 text-sky-300">
          <span className="size-2 rounded-full bg-vercel" /> Vercel
        </div>
        <div className="flex justify-center text-slate-500" title="Bearer-token boundary">
          <KeyRound className="size-3.5" aria-hidden />
        </div>
        <div className="flex items-center justify-end gap-1.5 text-orange-300">
          Northbridge cloud <span className="size-2 rounded-full bg-northbridge" />
        </div>
      </div>

      <ol className="relative mt-2 grid grid-cols-[1fr_36px_1fr] gap-y-2">
        <div
          aria-hidden
          className={`absolute bottom-0 left-1/2 top-0 w-px -translate-x-1/2 ${phase === "running" ? "flow-line" : "bg-white/15"}`}
        />
        {ORDER.map((stage) => {
          const s = stages[stage];
          const meta = STAGE_META[stage];
          const right = meta.side === "northbridge";
          const card = <HopCard stage={stage} state={s} nested={NESTED.has(stage)} right={right} />;
          return (
            <li key={stage} className="contents">
              <div className="min-w-0">{right ? null : card}</div>
              <div className="relative flex items-center justify-center">
                <span
                  className={`z-10 size-2.5 rounded-full ring-4 ring-slate-900 transition-colors ${
                    s.status === "done" ? (right ? "bg-northbridge" : "bg-vercel") : s.status === "running" ? "animate-pulse bg-white" : s.status === "error" ? "bg-rose-400" : "bg-slate-700"
                  }`}
                />
                <span
                  aria-hidden
                  className={`absolute top-1/2 h-px w-1/2 ${right ? "left-1/2" : "right-1/2"} ${
                    s.status === "idle" ? "bg-white/10" : right ? "bg-northbridge/60" : "bg-vercel/60"
                  }`}
                />
              </div>
              <div className="min-w-0">{right ? card : null}</div>
            </li>
          );
        })}
      </ol>

      <p className="mt-4 flex items-center gap-1.5 text-[11px] text-slate-500">
        <Lock className="size-3" aria-hidden /> Every arrow across the line is an HTTPS call with a bearer token. The portal holds no database credentials.
      </p>
    </section>
  );
}

function HopCard({ stage, state, nested, right }: { stage: Stage; state: StageState; nested: boolean; right: boolean }) {
  const meta = STAGE_META[stage];
  const Icon = state.status === "done" ? CheckCircle2 : state.status === "running" ? Loader2 : state.status === "error" ? XCircle : Circle;
  const withheld = state.redactions?.length ?? 0;
  return (
    <div
      className={`rounded-xl border px-3 py-2 transition duration-300 ${
        state.status === "idle"
          ? "border-white/5 bg-white/[0.02] opacity-50"
          : state.status === "error"
            ? "border-rose-400/40 bg-rose-500/10"
            : right
              ? "border-northbridge/30 bg-northbridge/[0.07]"
              : "border-vercel/30 bg-vercel/[0.07]"
      } ${state.status === "running" ? "shadow-[0_0_24px_-6px_rgb(255_255_255/0.35)]" : ""}`}
    >
      <div className="flex items-center gap-1.5">
        <Icon
          className={`size-3.5 shrink-0 ${state.status === "running" ? "animate-spin text-white" : state.status === "done" ? "text-emerald-300" : state.status === "error" ? "text-rose-300" : "text-slate-600"}`}
          aria-hidden
        />
        <span className="truncate text-xs font-semibold text-slate-100">{meta.label}</span>
        {state.durationMs != null && <span className="ml-auto shrink-0 font-mono text-[11px] text-slate-400">{dur(state.durationMs)}</span>}
      </div>
      <div className="mt-0.5 truncate font-mono text-[10px] text-slate-500">
        {nested ? "tool call · " : ""}
        {meta.endpoint}
      </div>
      {state.detail && <div className="rise mt-1 line-clamp-2 text-[11px] text-slate-300">{state.detail}</div>}
      {withheld > 0 && (
        <div className="rise mt-1.5 flex flex-wrap gap-1">
          {state.redactions!.map((r, i) => (
            <span key={i} className="inline-flex items-center gap-1 rounded bg-black/60 px-1.5 py-0.5 font-mono text-[10px] text-slate-300 ring-1 ring-white/10">
              <Lock className="size-2.5" aria-hidden />
              {r.target} withheld
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
