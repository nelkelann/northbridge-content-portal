import type { Flag } from "./schema";

export type Segment = { text: string; flagIndex: number | null };

/**
 * Splits text into plain and highlighted segments, one per flag excerpt found
 * (case-insensitive, first occurrence, earliest wins on overlap).
 */
export function segment(text: string, flags: Flag[]): Segment[] {
  const lower = text.toLowerCase();
  const ranges: Array<{ start: number; end: number; flagIndex: number }> = [];
  flags.forEach((f, flagIndex) => {
    const needle = f.excerpt.trim().replace(/^["“]|["”]$/g, "");
    if (!needle || needle === "(missing)") return;
    const start = lower.indexOf(needle.toLowerCase());
    if (start >= 0) ranges.push({ start, end: start + needle.length, flagIndex });
  });
  ranges.sort((a, b) => a.start - b.start);

  const out: Segment[] = [];
  let cursor = 0;
  for (const r of ranges) {
    if (r.start < cursor) continue; // overlaps an earlier highlight
    if (r.start > cursor) out.push({ text: text.slice(cursor, r.start), flagIndex: null });
    out.push({ text: text.slice(r.start, r.end), flagIndex: r.flagIndex });
    cursor = r.end;
  }
  if (cursor < text.length) out.push({ text: text.slice(cursor), flagIndex: null });
  return out;
}

/** Applies a flag's rewrite to the draft. Returns null when it can't be applied safely. */
export function applyFix(draft: string, flag: Flag): string | null {
  if (flag.excerpt.includes("[REDACTED")) return null; // the writer's original wording was never seen by the model
  if (flag.excerpt.trim() === "(missing)") {
    if (draft.toLowerCase().includes(flag.suggestedRewrite.toLowerCase())) return null;
    return `${draft.trimEnd()}\n\n${flag.suggestedRewrite}`;
  }
  const needle = flag.excerpt.trim().replace(/^["“]|["”]$/g, "");
  const i = draft.toLowerCase().indexOf(needle.toLowerCase());
  if (i < 0) return null;
  return draft.slice(0, i) + flag.suggestedRewrite + draft.slice(i + needle.length);
}
