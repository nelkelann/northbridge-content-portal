"use client";

import { CircleCheck, EyeOff, ShieldAlert, Sparkles } from "lucide-react";
import { SAMPLES, type Sample } from "@/lib/samples";

const OUTCOME: Record<Sample["outcome"], { icon: typeof CircleCheck; text: string; tone: string }> = {
  pass: { icon: CircleCheck, text: "Expect: pass", tone: "text-emerald-300 bg-emerald-400/10 ring-emerald-400/20" },
  fail: { icon: ShieldAlert, text: "Expect: fail", tone: "text-rose-300 bg-rose-400/10 ring-rose-400/20" },
  redact: { icon: EyeOff, text: "Expect: redaction", tone: "text-amber-200 bg-amber-300/10 ring-amber-300/20" },
};

export function ScenarioPicker({
  active,
  disabled,
  onPick,
}: {
  active: string | null;
  disabled: boolean;
  onPick: (key: string) => void;
}) {
  return (
    <section>
      <div className="mb-3 flex items-center gap-2 text-xs font-medium uppercase tracking-widest text-slate-400">
        <Sparkles className="size-3.5" aria-hidden /> One-click scenarios: each loads a draft and runs it
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {SAMPLES.map((s, i) => {
          const o = OUTCOME[s.outcome];
          const isActive = active === s.key;
          return (
            <button
              key={s.key}
              onClick={() => onPick(s.key)}
              disabled={disabled}
              className={`group relative overflow-hidden rounded-2xl border p-4 text-left transition duration-200 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0 ${
                isActive
                  ? "border-sky-400/60 bg-sky-400/10 shadow-[0_0_0_1px_rgb(56_189_248/0.3),0_10px_40px_-10px_rgb(56_189_248/0.5)]"
                  : "border-white/10 bg-white/[0.03] hover:border-white/25 hover:bg-white/[0.06]"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="font-mono text-xs text-slate-500">0{i + 1}</span>
                <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ${o.tone}`}>
                  <o.icon className="size-3" aria-hidden />
                  {o.text}
                </span>
              </div>
              <div className="mt-2 font-semibold text-white">{s.label.replace(/^\d · /, "")}</div>
              <p className="mt-1 text-sm leading-snug text-slate-400">{s.blurb}</p>
              <div className="mt-3 flex gap-1.5 font-mono text-[11px] text-slate-500">
                <span>{s.requestId}</span>·<span>{s.channel}</span>·<span>{s.audience}</span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
