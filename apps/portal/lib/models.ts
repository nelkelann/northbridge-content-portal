// Shared (client + server) list of models a reviewer may pick in the UI.
// DECISION: a fixed allowlist. The route is public, so clients choose from
// vetted gateway model IDs (all flagged zero-data-retention + no-training in
// the AI Gateway catalogue) and can never pass an arbitrary model string.
export const MODEL_OPTIONS = [
  { id: "anthropic/claude-sonnet-5.5", label: "Claude Sonnet 5.5", vendor: "Anthropic", note: "Most thorough", onBedrock: true },
  { id: "anthropic/claude-haiku-5.5", label: "Claude Haiku 5.5", vendor: "Anthropic", note: "~13× cheaper", onBedrock: true },
  // Served via Google Vertex, not Bedrock: under the "Bedrock only" policy the gateway refuses it.
  { id: "google/gemini-3.5-flash", label: "Gemini 3.5 Flash", vendor: "Google", note: "Not on Bedrock", onBedrock: false },
] as const;

export type ModelId = (typeof MODEL_OPTIONS)[number]["id"];
export const MODEL_IDS = MODEL_OPTIONS.map((m) => m.id) as [ModelId, ...ModelId[]];

// DECISION: the provider policy is Northbridge's call, so the demo makes it a visible switch.
// "bedrock-only" is a hard gateway filter (`only`): nothing can be served outside Bedrock, and a
// model Bedrock doesn't serve is refused by the gateway itself, not by our UI. "bedrock-preferred"
// is a preference (`order`) that keeps cross-provider failover. Production would pin the same
// rule team-wide with the AI Gateway provider allowlist so application code can't bypass it.
export const PROVIDER_POLICIES = ["bedrock-only", "bedrock-preferred"] as const;
export type ProviderPolicy = (typeof PROVIDER_POLICIES)[number];
export const onBedrock = (id: string) => MODEL_OPTIONS.find((m) => m.id === id)?.onBedrock ?? true;

/** Model IDs suffixed with this never resolve, which forces AI Gateway onto the fallback chain. */
export const OUTAGE_SUFFIX = "-simulated-outage";
