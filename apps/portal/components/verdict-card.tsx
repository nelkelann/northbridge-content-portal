"use client";

import { ArrowRight, Check, Copy, ShieldAlert, ShieldCheck, Wand2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { applyFix } from "@/lib/highlight";
import type { PrecheckResult } from "@/lib/schema";
import { SEVERITY, SeverityBadge } from "./severity";

export function VerdictCard({
  result,
  activeFlag,
  applied,
  draft,
  onFlag,
  onFix,
  onFixAll,
}: {
  result: PrecheckResult;
  activeFlag: number | null;
  applied: Set<number>;
  draft: string;
  onFlag: (i: number) => void;
  onFix: (i: number) => void;
  onFixAll: () => void;
}) {
  const pass = result.verdict === "pass";
  const counts = (["high", "medium", "low"] as const).map((s) => [s, result.flags.filter((f) => f.severity === s).length] as const);
  const fixable = result.flags.filter((f, i) => !applied.has(i) && applyFix(draft, f) != null).length;

  return (
    <section className="rise overflow-hidden rounded-2xl border border-white/10 bg-slate-900/70 shadow-2xl shadow-black/40 backdrop-blur">
      <div
        className={`flex items-center gap-4 px-5 py-4 ${
          pass ? "bg-gradient-to-r from-emerald-500/20 to-transparent" : "bg-gradient-to-r from-rose-500/20 to-transparent"
        }`}
      >
        <div className={`grid size-12 place-items-center rounded-2xl ${pass ? "bg-emerald-400/15 text-emerald-300" : "bg-rose-400/15 text-rose-300"}`}>
          {pass ? <ShieldCheck className="size-7" aria-hidden /> : <ShieldAlert className="size-7" aria-hidden />}
        </div>
        <div className="min-w-0 flex-1">
          <div className={`text-2xl font-bold tracking-tight ${pass ? "text-emerald-200" : "text-rose-200"}`}>{pass ? "Pass" : "Fail"}</div>
          <div className="text-xs text-slate-400">{pass ? "Clear to send to formal compliance review" : "Needs changes before formal review"}</div>
        </div>
        <div className="flex gap-1.5">
          {counts
            .filter(([, n]) => n > 0)
            .map(([s, n]) => {
              const Icon = SEVERITY[s].icon;
              return (
                <span key={s} className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold ring-1 ${SEVERITY[s].badge}`}>
                  <Icon className="size-3" aria-hidden /> {n} {SEVERITY[s].label.toLowerCase()}
                </span>
              );
            })}
        </div>
      </div>

      <p className="px-5 pt-4 text-sm leading-relaxed text-slate-300">{result.summary}</p>

      {result.flags.length > 0 && (
        <div className="flex items-center justify-between px-5 pt-4">
          <span className="text-[11px] font-medium uppercase tracking-widest text-slate-500">
            {result.flags.length} flag{result.flags.length === 1 ? "" : "s"} · click to locate in draft
          </span>
          {fixable > 1 && (
            <button onClick={onFixAll} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-400/10 px-2.5 py-1 text-xs font-medium text-emerald-200 ring-1 ring-emerald-400/30 transition hover:bg-emerald-400/20">
              <Wand2 className="size-3.5" aria-hidden /> Apply {fixable} fixes
            </button>
          )}
        </div>
      )}

      <ul className="space-y-2 p-5 pt-3">
        {result.flags.map((f, i) => (
          <FlagItem
            key={i}
            index={i}
            flag={f}
            active={activeFlag === i}
            applied={applied.has(i)}
            canFix={!applied.has(i) && applyFix(draft, f) != null}
            onFlag={onFlag}
            onFix={onFix}
          />
        ))}
      </ul>
    </section>
  );
}

function FlagItem({
  index,
  flag,
  active,
  applied,
  canFix,
  onFlag,
  onFix,
}: {
  index: number;
  flag: PrecheckResult["flags"][number];
  active: boolean;
  applied: boolean;
  canFix: boolean;
  onFlag: (i: number) => void;
  onFix: (i: number) => void;
}) {
  const ref = useRef<HTMLLIElement>(null);
  const [copied, setCopied] = useState(false);
  const missing = flag.excerpt.trim() === "(missing)";
  const redacted = flag.excerpt.includes("[REDACTED");

  useEffect(() => {
    if (active) ref.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [active]);

  return (
    <li
      ref={ref}
      onClick={() => onFlag(index)}
      className={`group cursor-pointer rounded-xl border p-3 transition ${
        active ? "border-white/30 bg-white/[0.07]" : "border-white/10 bg-white/[0.02] hover:border-white/20"
      } ${applied ? "opacity-60" : ""}`}
    >
      <div className="flex items-center gap-2">
        <SeverityBadge severity={flag.severity} />
        <code className="font-mono text-[11px] text-slate-400">{flag.ruleId}</code>
        {applied && (
          <span className="ml-auto inline-flex items-center gap-1 text-[11px] text-emerald-300">
            <Check className="size-3" aria-hidden /> applied
          </span>
        )}
      </div>
      <p className="mt-2 text-sm text-slate-200">{flag.issue}</p>
      <div className="mt-2 grid items-stretch gap-2 sm:grid-cols-[1fr_auto_1fr]">
        <div className="rounded-lg bg-rose-500/10 px-2.5 py-2 font-mono text-[12px] leading-snug text-rose-100/90 ring-1 ring-rose-400/20">
          {missing ? <span className="italic text-rose-200/70">Required text not found</span> : <span className={applied ? "line-through" : ""}>{flag.excerpt}</span>}
        </div>
        <ArrowRight className="hidden size-4 self-center text-slate-500 sm:block" aria-hidden />
        <div className="rounded-lg bg-emerald-500/10 px-2.5 py-2 font-mono text-[12px] leading-snug text-emerald-100/90 ring-1 ring-emerald-400/20">
          {flag.suggestedRewrite}
        </div>
      </div>
      <div className="mt-2 flex items-center gap-2">
        <button
          onClick={(e) => {
            e.stopPropagation();
            onFix(index);
          }}
          disabled={!canFix}
          title={redacted ? "Contains restricted content the model never saw. Edit this one by hand." : undefined}
          className="inline-flex items-center gap-1.5 rounded-lg bg-white/5 px-2.5 py-1 text-xs text-slate-200 ring-1 ring-white/10 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Wand2 className="size-3.5" aria-hidden /> {missing ? "Add disclosure" : "Apply fix"}
        </button>
        <button
          onClick={(e) => {
            e.stopPropagation();
            void navigator.clipboard.writeText(flag.suggestedRewrite).then(() => {
              setCopied(true);
              setTimeout(() => setCopied(false), 1200);
            });
          }}
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs text-slate-400 transition hover:text-slate-200"
        >
          {copied ? <Check className="size-3.5" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
          {copied ? "Copied" : "Copy"}
        </button>
        {redacted && !applied && <span className="text-[11px] text-slate-500">Restricted wording. Edit by hand.</span>}
      </div>
    </li>
  );
}
