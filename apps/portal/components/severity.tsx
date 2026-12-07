import { Info, OctagonAlert, TriangleAlert } from "lucide-react";
import type { Flag } from "@/lib/schema";

// Status colours are reserved for severity and always ship with an icon + label, never colour alone.
export const SEVERITY: Record<
  Flag["severity"],
  { label: string; icon: typeof Info; badge: string; mark: string; dashed: string; dot: string }
> = {
  high: {
    label: "High",
    icon: OctagonAlert,
    badge: "bg-rose-500/15 text-rose-200 ring-rose-400/30",
    mark: "bg-rose-500/20 decoration-rose-400",
    dashed: "border-rose-400/40 text-rose-200",
    dot: "bg-rose-400",
  },
  medium: {
    label: "Medium",
    icon: TriangleAlert,
    badge: "bg-yellow-400/15 text-yellow-100 ring-yellow-300/30",
    mark: "bg-yellow-400/15 decoration-yellow-300",
    dashed: "border-yellow-300/40 text-yellow-100",
    dot: "bg-yellow-300",
  },
  low: {
    label: "Low",
    icon: Info,
    badge: "bg-slate-400/15 text-slate-200 ring-slate-300/20",
    mark: "bg-slate-400/15 decoration-slate-300",
    dashed: "border-slate-300/30 text-slate-300",
    dot: "bg-slate-300",
  },
};

export function SeverityBadge({ severity }: { severity: Flag["severity"] }) {
  const s = SEVERITY[severity];
  return (
    <span className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ring-1 ${s.badge}`}>
      <s.icon className="size-3" aria-hidden />
      {s.label}
    </span>
  );
}
