import { db } from "./db";

export type Redaction = {
  scope: "field" | "term";
  target: string; // field name, or term category (the term itself is never returned)
  classification: string;
  reason: string;
};

type RestrictedField = { field_name: string; classification: string; reason: string };
type RestrictedTerm = { term: string; category: string; replacement: string };

/** Strip every field listed in restricted_fields for this table. */
export async function redactRecord<T extends Record<string, unknown>>(
  table: string,
  record: T,
): Promise<{ data: Partial<T>; redactions: Redaction[] }> {
  const sql = db();
  const restricted = (await sql`
    SELECT field_name, classification, reason FROM restricted_fields WHERE table_name = ${table}
  `) as RestrictedField[];

  const data: Partial<T> = { ...record };
  const redactions: Redaction[] = [];
  for (const f of restricted) {
    if (!(f.field_name in data)) continue;
    // DECISION: remove the key entirely (not null it out) so nothing downstream
    // can tell the difference between "restricted" and "absent". We still report
    // that a field was withheld so the Governance panel can show it.
    const hadValue = data[f.field_name] != null;
    delete data[f.field_name];
    if (hadValue) {
      redactions.push({ scope: "field", target: f.field_name, classification: f.classification, reason: f.reason });
    }
  }
  return { data, redactions };
}

/** Replace restricted terms in free text. Returns redacted text plus what was replaced (by category, never the value). */
export async function redactText(text: string): Promise<{ text: string; redactions: Redaction[] }> {
  const sql = db();
  // Longest first so "Halvorsen Pension Trust" wins over "Halvorsen".
  const terms = (await sql`
    SELECT term, category, replacement FROM restricted_terms ORDER BY length(term) DESC
  `) as RestrictedTerm[];

  let out = text;
  // Aggregate by category so "Halvorsen Pension Trust" and "Halvorsen" report as one client_name redaction.
  const counts = new Map<string, { count: number; replacement: string }>();
  for (const t of terms) {
    const pattern = new RegExp(escapeRegExp(t.term), "gi");
    const matches = out.match(pattern);
    if (!matches) continue;
    out = out.replace(pattern, t.replacement);
    const prev = counts.get(t.category);
    counts.set(t.category, { count: (prev?.count ?? 0) + matches.length, replacement: t.replacement });
  }
  const redactions: Redaction[] = [...counts].map(([category, { count, replacement }]) => ({
    scope: "term",
    target: category,
    classification: category === "client_name" ? "confidential-client" : "mnpi",
    reason: `${count} occurrence(s) of a restricted ${category.replace("_", " ")} replaced with ${replacement}`,
  }));
  return { text: out, redactions };
}

function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
