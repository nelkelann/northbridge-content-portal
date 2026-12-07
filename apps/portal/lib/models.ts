// Shared (client + server) list of models a reviewer may pick in the UI.
// DECISION: a fixed allowlist. The route is public, so clients choose from
// vetted gateway model IDs (all flagged zero-data-retention + no-training in
// the AI Gateway catalogue) and can never pass an arbitrary model string.
export const MODEL_OPTIONS = [
  { id: "anthropic/claude-sonnet-5.5", label: "Claude Sonnet 5.5", vendor: "Anthropic", note: "Most thorough" },
  { id: "anthropic/claude-haiku-5.5", label: "Claude Haiku 5.5", vendor: "Anthropic", note: "~20× cheaper" },
  { id: "google/gemini-3.5-flash", label: "Gemini 3.5 Flash", vendor: "Google", note: "Different vendor" },
] as const;

export type ModelId = (typeof MODEL_OPTIONS)[number]["id"];
export const MODEL_IDS = MODEL_OPTIONS.map((m) => m.id) as [ModelId, ...ModelId[]];

/** Model IDs suffixed with this never resolve, which forces AI Gateway onto the fallback chain. */
export const OUTAGE_SUFFIX = "-simulated-outage";
