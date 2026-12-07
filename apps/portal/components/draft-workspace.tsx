"use client";

import { Eye, FilePenLine, Loader2, Lock, Play, RotateCcw } from "lucide-react";
import { useEffect, useRef } from "react";
import type { Governance } from "@/lib/events";
import { segment } from "@/lib/highlight";
import { SAMPLES } from "@/lib/samples";
import type { PrecheckResult } from "@/lib/schema";
import { SEVERITY } from "./severity";

export function DraftWorkspace(props: {
  requestId: string;
  onRequestId: (id: string) => void;
  draft: string;
  onDraft: (t: string) => void;
  tab: "edit" | "review";
  onTab: (t: "edit" | "review") => void;
  context: Record<string, unknown> | null;
  data: { result: PrecheckResult; governance: Governance } | null;
  activeFlag: number | null;
  onFlag: (i: number) => void;
  running: boolean;
  editedSinceRun: boolean;
  appliedCount: number;
  onRun: () => void;
  controls: React.ReactNode;
}) {
  const { data, tab, running } = props;
  const sample = SAMPLES.find((s) => s.requestId === props.requestId);
  const chips = props.context
    ? [props.context.channel, props.context.audience, props.context.status, props.context.campaign]
    : [sample?.channel, sample?.audience];

  return (
    <section className="flex flex-col self-start rounded-2xl border border-white/10 bg-slate-900/70 shadow-2xl shadow-black/40 backdrop-blur xl:sticky xl:top-6">
      <header className="flex flex-wrap items-center gap-3 border-b border-white/10 px-5 py-3">
        <label className="flex items-center gap-2 text-xs text-slate-400">
          Workfront
          <select
            value={props.requestId}
            onChange={(e) => props.onRequestId(e.target.value)}
            className="rounded-lg border border-white/10 bg-black/40 px-2 py-1 font-mono text-xs text-slate-100 outline-none focus:border-sky-400/60"
          >
            {SAMPLES.map((s) => (
              <option key={s.requestId} value={s.requestId}>
                {s.requestId}
              </option>
            ))}
          </select>
        </label>
        <div className="flex flex-wrap gap-1.5">
          {chips.filter(Boolean).map((c) => (
            <span key={String(c)} className="rise rounded-full bg-white/5 px-2 py-0.5 text-[11px] text-slate-300 ring-1 ring-white/10">
              {String(c)}
            </span>
          ))}
          {props.context && (
            <span className="rise inline-flex items-center gap-1 rounded-full bg-northbridge/10 px-2 py-0.5 text-[11px] text-orange-200 ring-1 ring-northbridge/30">
              <Lock className="size-3" aria-hidden /> from Northbridge API, redacted
            </span>
          )}
        </div>
        <div className="ml-auto flex rounded-lg bg-black/30 p-0.5 ring-1 ring-white/10">
          <TabButton on={tab === "edit"} onClick={() => props.onTab("edit")} icon={<FilePenLine className="size-3.5" />}>
            Edit
          </TabButton>
          <TabButton on={tab === "review"} disabled={!data} onClick={() => props.onTab("review")} icon={<Eye className="size-3.5" />}>
            Model&apos;s view
          </TabButton>
        </div>
      </header>

      <div className="relative min-h-[360px]">
        {tab === "edit" || !data ? (
          <textarea
            value={props.draft}
            onChange={(e) => props.onDraft(e.target.value)}
            maxLength={4000}
            spellCheck={false}
            className="h-full min-h-[360px] w-full resize-none bg-transparent px-5 py-4 font-mono text-[13px] leading-relaxed text-slate-200 outline-none placeholder:text-slate-600"
            placeholder="Paste a draft…"
          />
        ) : (
          <ModelView data={data} activeFlag={props.activeFlag} onFlag={props.onFlag} />
        )}
      </div>

      <footer className="space-y-4 border-t border-white/10 px-5 py-4">
        {props.controls}
        <div className="flex items-center gap-3">
          <span className="font-mono text-xs text-slate-500">{props.draft.length.toLocaleString()}/4,000</span>
          {props.appliedCount > 0 && props.editedSinceRun && (
            <span className="rise text-xs text-emerald-300">
              {props.appliedCount} fix{props.appliedCount === 1 ? "" : "es"} applied. Re-run to confirm.
            </span>
          )}
          <button
            onClick={props.onRun}
            disabled={running}
            className="ml-auto inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-sky-900/40 transition hover:brightness-110 active:scale-[0.98] disabled:opacity-60"
          >
            {running ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : data && props.editedSinceRun ? (
              <RotateCcw className="size-4" aria-hidden />
            ) : (
              <Play className="size-4" aria-hidden />
            )}
            {running ? "Checking…" : data && props.editedSinceRun ? "Re-run pre-check" : "Run pre-check"}
          </button>
        </div>
      </footer>
    </section>
  );
}

function TabButton({
  on,
  disabled,
  onClick,
  icon,
  children,
}: {
  on: boolean;
  disabled?: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs transition disabled:opacity-40 ${
        on ? "bg-white/10 text-white" : "text-slate-400 hover:text-slate-200"
      }`}
    >
      {icon}
      {children}
    </button>
  );
}

/** The exact text the model received: redactions as black bars, flagged excerpts highlighted by severity. */
function ModelView({
  data,
  activeFlag,
  onFlag,
}: {
  data: { result: PrecheckResult; governance: Governance };
  activeFlag: number | null;
  onFlag: (i: number) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { flags } = data.result;
  const segments = segment(data.governance.redactedDraft, flags);
  const missing = flags.map((f, i) => ({ f, i })).filter(({ f }) => f.excerpt.trim() === "(missing)");

  useEffect(() => {
    if (activeFlag == null) return;
    ref.current?.querySelector(`[data-flag="${activeFlag}"]`)?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [activeFlag]);

  return (
    <div ref={ref} className="max-h-[520px] overflow-y-auto px-5 py-4">
      <p className="mb-3 text-[11px] uppercase tracking-widest text-slate-500">
        Exactly what the model received. Black bars were removed by Northbridge before leaving their cloud.
      </p>
      <div className="whitespace-pre-wrap font-mono text-[13px] leading-relaxed text-slate-300">
        {segments.map((s, k) =>
          s.flagIndex == null ? (
            <Redacted key={k} text={s.text} />
          ) : (
            <mark
              key={`${k}-${activeFlag === s.flagIndex}`}
              data-flag={s.flagIndex}
              onClick={() => onFlag(s.flagIndex!)}
              title={`${flags[s.flagIndex].ruleId}: ${flags[s.flagIndex].issue}`}
              className={`cursor-pointer rounded px-0.5 text-inherit underline decoration-2 underline-offset-4 transition ${
                SEVERITY[flags[s.flagIndex].severity].mark
              } ${activeFlag === s.flagIndex ? "pulse-mark ring-2 ring-white/60" : ""}`}
            >
              <Redacted text={s.text} />
            </mark>
          ),
        )}
      </div>
      {missing.length > 0 && (
        <div className="mt-4 space-y-2">
          {missing.map(({ f, i }) => (
            <button
              key={`${i}-${activeFlag === i}`}
              data-flag={i}
              onClick={() => onFlag(i)}
              className={`block w-full rounded-lg border border-dashed px-3 py-2 text-left text-xs transition hover:bg-white/5 ${
                SEVERITY[f.severity].dashed
              } ${activeFlag === i ? "pulse-mark ring-2 ring-white/60" : ""}`}
            >
              <span className="font-semibold">Missing · {f.ruleId}</span>
              <span className="ml-2 text-slate-400">{f.suggestedRewrite}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Redacted({ text }: { text: string }) {
  const parts = text.split(/(\[REDACTED:[A-Z_]+\])/);
  return (
    <>
      {parts.map((p, i) =>
        /^\[REDACTED:/.test(p) ? (
          <span
            key={i}
            title={`${p}: withheld by the Northbridge API layer`}
            className="mx-0.5 inline-flex items-center gap-1 rounded bg-black px-1.5 align-baseline text-[10px] font-semibold uppercase tracking-wider text-slate-500 ring-1 ring-white/15"
          >
            <Lock className="size-2.5" aria-hidden />
            {p.slice(10, -1).toLowerCase()}
          </span>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}
