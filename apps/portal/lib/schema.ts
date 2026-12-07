import { z } from "zod";
import { MODEL_IDS, PROVIDER_POLICIES } from "./models";

// The structured output contract. The UI renders exactly this shape.
export const flagSchema = z.object({
  ruleId: z.string().describe("ID of the violated rule, exactly as returned by getApprovedLanguage, e.g. NB-PERF-001"),
  severity: z.enum(["high", "medium", "low"]).describe("Severity of the rule as defined in the rules library"),
  excerpt: z
    .string()
    .describe('The offending text copied verbatim from the draft. For a missing required disclosure use "(missing)".'),
  issue: z.string().describe("One sentence explaining why this breaks the rule"),
  suggestedRewrite: z
    .string()
    .describe("Replacement text that complies. For a missing disclosure, the exact required text to add."),
});

export const precheckSchema = z.object({
  verdict: z.enum(["pass", "fail"]).describe("fail if there is any high or medium severity flag, otherwise pass"),
  summary: z.string().describe("Two sentences max, written for the content writer"),
  flags: z.array(flagSchema),
});

export type Flag = z.infer<typeof flagSchema>;
export type PrecheckResult = z.infer<typeof precheckSchema>;

export const requestSchema = z.object({
  requestId: z.string().regex(/^WF-\d{4,6}$/i, "Workfront request IDs look like WF-10421"),
  // DECISION: cap draft size. This is a public, unauthenticated demo that spends
  // real tokens; a cap bounds cost per call and keeps prompt-stuffing in check.
  draft: z.string().trim().min(20, "Draft is too short").max(4000, "Draft is limited to 4,000 characters"),
  model: z.enum(MODEL_IDS).optional(),
  providerPolicy: z.enum(PROVIDER_POLICIES).default("bedrock-only"),
  simulateOutage: z.boolean().default(false),
});

export type PrecheckOptions = Pick<z.infer<typeof requestSchema>, "model" | "providerPolicy" | "simulateOutage">;
