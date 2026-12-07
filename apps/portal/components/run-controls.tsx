"use client";

import { Cloud, Zap } from "lucide-react";
import { MODEL_OPTIONS, type ModelId } from "@/lib/models";

export function RunControls({
  model,
  onModel,
  viaBedrock,
  onViaBedrock,
  outage,
  onOutage,
  disabled,
}: {
  model: ModelId;
  onModel: (m: ModelId) => void;
  viaBedrock: boolean;
  onViaBedrock: (v: boolean) => void;
  outage: boolean;
  onOutage: (v: boolean) => void;
  disabled: boolean;
}) {
  return (
    <div className="space-y-3">
      <div>
        <div className="mb-1.5 text-[11px] font-medium uppercase tracking-widest text-slate-500">
          Model · switched per request through AI Gateway, no code change
        </div>
        <div role="radiogroup" className="grid grid-cols-3 gap-1 rounded-xl bg-black/30 p-1 ring-1 ring-white/10">
          {MODEL_OPTIONS.map((m) => {
            const on = model === m.id;
            return (
              <button
                key={m.id}
                role="radio"
                aria-checked={on}
                disabled={disabled}
                onClick={() => onModel(m.id)}
                className={`rounded-lg px-2 py-1.5 text-left transition disabled:opacity-60 ${
                  on ? "bg-white/10 text-white shadow ring-1 ring-white/15" : "text-slate-400 hover:bg-white/5 hover:text-slate-200"
                }`}
              >
                <div className="text-xs font-semibold">{m.label}</div>
                <div className="text-[10px] text-slate-500">{m.note}</div>
              </button>
            );
          })}
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Toggle
          on={viaBedrock}
          onChange={onViaBedrock}
          disabled={disabled}
          icon={<Cloud className="size-3.5" aria-hidden />}
          label="Prefer Amazon Bedrock"
          hint="Gateway provider order: bedrock → anthropic"
        />
        <Toggle
          on={outage}
          onChange={onOutage}
          disabled={disabled}
          icon={<Zap className="size-3.5" aria-hidden />}
          label="Simulate primary outage"
          hint="Primary model unreachable → gateway falls back"
          tone="amber"
        />
      </div>
    </div>
  );
}

function Toggle({
  on,
  onChange,
  disabled,
  icon,
  label,
  hint,
  tone = "sky",
}: {
  on: boolean;
  onChange: (v: boolean) => void;
  disabled: boolean;
  icon: React.ReactNode;
  label: string;
  hint: string;
  tone?: "sky" | "amber";
}) {
  const onStyle = tone === "amber" ? "bg-amber-300/10 text-amber-100 ring-amber-300/40" : "bg-sky-400/10 text-sky-100 ring-sky-400/40";
  const knob = tone === "amber" ? "bg-amber-300" : "bg-sky-400";
  return (
    <button
      role="switch"
      aria-checked={on}
      disabled={disabled}
      onClick={() => onChange(!on)}
      title={hint}
      className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-xs ring-1 transition disabled:opacity-60 ${
        on ? onStyle : "text-slate-400 ring-white/10 hover:text-slate-200 hover:ring-white/20"
      }`}
    >
      <span className={`relative h-4 w-7 rounded-full transition ${on ? "bg-white/20" : "bg-white/10"}`}>
        <span className={`absolute top-0.5 size-3 rounded-full transition-all ${on ? `left-3.5 ${knob}` : "left-0.5 bg-slate-500"}`} />
      </span>
      {icon}
      {label}
    </button>
  );
}
