import { ArrowUpRight, Building2, Coins, FileLock2, Gauge, KeyRound, ListChecks, Lock, ShieldCheck } from "lucide-react";
import { AutoRefresh } from "@/components/auto-refresh";
import { BoundaryProbe } from "@/components/boundary-probe";
import { db } from "@/lib/db";

// DECISION: this console reads the database directly because it IS the customer side of the
// boundary. It shows run metadata and the restricted registry's shape (field names, term counts),
// never draft text or restricted values. In production it would sit behind Northbridge SSO; it is
// public here only so a reviewer can see the customer-side record without credentials.
export const dynamic = "force-dynamic";

const PORTAL = process.env.PORTAL_URL ?? "https://northbridge-portal-three.vercel.app";

type Row = Record<string, unknown>;

async function load() {
  const sql = db();
  const [kpi, campaigns, recent, fields, terms] = await Promise.all([
    sql`SELECT count(*)::int AS runs,
               count(*) FILTER (WHERE verdict = 'pass')::int AS passed,
               count(*) FILTER (WHERE verdict = 'error')::int AS errors,
               coalesce(sum(cost_usd), 0)::float AS spend,
               coalesce(sum(jsonb_array_length(redactions)), 0)::int AS withheld,
               coalesce(avg(latency_ms), 0)::int AS avg_latency
        FROM audit_log`,
    sql`SELECT w.campaign,
               count(*)::int AS runs,
               count(*) FILTER (WHERE a.verdict = 'pass')::int AS passed,
               coalesce(sum(a.cost_usd), 0)::float AS spend,
               count(a.cost_usd)::int AS costed,
               array_agg(DISTINCT a.provider) FILTER (WHERE a.provider IS NOT NULL) AS providers
        FROM audit_log a JOIN workfront_requests w ON w.id = a.request_id
        GROUP BY w.campaign ORDER BY spend DESC, runs DESC`,
    sql`SELECT a.id, a.created_at, a.request_id, a.verdict, jsonb_array_length(a.flags)::int AS flags,
               a.model_used, a.provider, a.cost_usd::float AS cost, a.latency_ms,
               jsonb_array_length(a.redactions)::int AS withheld,
               jsonb_array_length(a.model_attempts)::int AS attempts,
               w.campaign
        FROM audit_log a LEFT JOIN workfront_requests w ON w.id = a.request_id
        ORDER BY a.id DESC LIMIT 12`,
    sql`SELECT table_name, field_name, classification, reason FROM restricted_fields ORDER BY field_name`,
    sql`SELECT category, count(*)::int AS n FROM restricted_terms GROUP BY category ORDER BY category`,
  ]);
  return { kpi: kpi[0] as Row, campaigns, recent, fields, terms };
}

const usd = (n: number) => (n === 0 ? "$0" : n < 0.01 ? `$${n.toFixed(4)}` : `$${n.toFixed(3)}`);
const ago = (d: unknown) => {
  const s = Math.max(0, Math.round((Date.now() - new Date(String(d)).getTime()) / 1000));
  return s < 60 ? `${s}s ago` : s < 3600 ? `${Math.round(s / 60)}m ago` : s < 86400 ? `${Math.round(s / 3600)}h ago` : `${Math.round(s / 86400)}d ago`;
};

export default async function Console() {
  const { kpi, campaigns, recent, fields, terms } = await load();
  const maxSpend = Math.max(...campaigns.map((c) => Number(c.spend)), 0.000001);
  const passRate = Number(kpi.runs) ? Math.round((Number(kpi.passed) / Number(kpi.runs)) * 100) : 0;

  return (
    <div className="min-h-screen">
      <AutoRefresh seconds={5} />
      <nav className="border-b border-white/10 bg-black/40 backdrop-blur">
        <div className="mx-auto flex max-w-[1280px] items-center gap-3 px-6 py-3">
          <div className="grid size-8 place-items-center rounded-lg bg-northbridge text-white shadow-lg shadow-orange-950/60">
            <Building2 className="size-4" aria-hidden />
          </div>
          <div className="leading-tight">
            <div className="text-sm font-semibold text-white">Northbridge Capital · API layer</div>
            <div className="text-[11px] text-stone-500">Customer-side console · stand-in for Northbridge&apos;s AWS account</div>
          </div>
          <a
            href={PORTAL}
            target="_blank"
            rel="noreferrer"
            className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-vercel/10 px-2.5 py-1 text-xs text-sky-200 ring-1 ring-vercel/30 transition hover:bg-vercel/20"
          >
            <span className="size-1.5 rounded-full bg-vercel" /> Open the portal (Vercel) <ArrowUpRight className="size-3" />
          </a>
        </div>
      </nav>

      <main className="mx-auto max-w-[1280px] space-y-6 px-6 py-8">
        <header className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-orange-300">The other side of the boundary</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-white">What Northbridge sees</h1>
          <p className="mt-3 text-[15px] leading-relaxed text-stone-400">
            The portal on Vercel never touches this database. It calls this API with a bearer token. Here the data is filtered
            through the restricted-data registry, and every pre-check is written to the regulatory audit log, including what the AI cost,
            so Compliance and Finance work from the same record. This page updates live every 5 seconds.
          </p>
        </header>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Kpi icon={ListChecks} label="Pre-checks recorded" value={String(kpi.runs)} sub={`${passRate}% passed${Number(kpi.errors) ? ` · ${kpi.errors} errored` : ""}`} />
          <Kpi icon={Coins} label="AI spend recorded" value={usd(Number(kpi.spend))} sub="from AI Gateway cost metadata" />
          <Kpi icon={FileLock2} label="Items withheld" value={String(kpi.withheld)} sub="restricted fields + terms" />
          <Kpi icon={Gauge} label="Avg run time" value={`${(Number(kpi.avg_latency) / 1000).toFixed(1)} s`} sub="end to end, incl. model" />
          <Kpi icon={KeyRound} label="Portal DB access" value="None" sub="HTTPS + bearer token only" />
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <Card icon={Coins} title="AI spend by campaign" note="Finance view · audit_log joined to Workfront campaign">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-widest text-stone-500">
                  <th className="pb-2 font-medium">Campaign</th>
                  <th className="pb-2 text-right font-medium">Runs</th>
                  <th className="pb-2 text-right font-medium">Passed</th>
                  <th className="w-[38%] pb-2 pl-4 font-medium">Spend</th>
                </tr>
              </thead>
              <tbody>
                {campaigns.map((c) => (
                  <tr key={String(c.campaign)} className="border-t border-white/5">
                    <td className="py-2.5 pr-2">
                      <div className="text-stone-100">{String(c.campaign)}</div>
                      <div className="text-[11px] text-stone-500">{((c.providers as string[] | null) ?? []).join(", ") || "no costed runs yet"}</div>
                    </td>
                    <td className="py-2.5 text-right font-mono text-stone-300">{String(c.runs)}</td>
                    <td className="py-2.5 text-right font-mono text-stone-300">{String(c.passed)}</td>
                    <td className="py-2.5 pl-4">
                      <div className="flex items-center gap-2" title={`${usd(Number(c.spend))} across ${c.costed} costed run(s)`}>
                        <div className="h-2.5 flex-1 bg-white/5">
                          <div className="h-full rounded-r-[4px] bg-northbridge" style={{ width: `${Math.max((Number(c.spend) / maxSpend) * 100, Number(c.spend) > 0 ? 2 : 0)}%` }} />
                        </div>
                        <span className="w-16 text-right font-mono text-xs text-stone-300">{usd(Number(c.spend))}</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-[11px] text-stone-500">
              Every AI Gateway call is also tagged <code className="text-stone-400">workfront:&lt;request&gt;</code>, so the same spend can be queried in Vercel&apos;s AI Gateway reporting. Runs recorded before cost tracking show as $0.
            </p>
          </Card>

          <div className="space-y-6">
            <Card icon={ShieldCheck} title="Restricted-data registry" note="enforced on every response">
              <ul className="space-y-2">
                {fields.map((f) => (
                  <li key={String(f.field_name)} className="rounded-lg border border-white/5 bg-white/[0.02] px-3 py-2">
                    <div className="flex items-center gap-2">
                      <Lock className="size-3 text-orange-300" aria-hidden />
                      <code className="font-mono text-xs text-stone-100">
                        {String(f.table_name)}.{String(f.field_name)}
                      </code>
                      <span className="ml-auto rounded bg-northbridge/15 px-1.5 text-[10px] uppercase tracking-wide text-orange-200">{String(f.classification)}</span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-stone-500">{String(f.reason)}</div>
                  </li>
                ))}
                {terms.map((t) => (
                  <li key={String(t.category)} className="rounded-lg border border-white/5 bg-white/[0.02] px-3 py-2 text-xs">
                    <Lock className="mr-2 inline size-3 text-orange-300" aria-hidden />
                    <span className="text-stone-100">
                      {String(t.n)} restricted {String(t.category).replace("_", " ")} term{Number(t.n) === 1 ? "" : "s"}
                    </span>
                    <span className="text-stone-500"> · values never leave this system, not even to this page</span>
                  </li>
                ))}
              </ul>
            </Card>
            <BoundaryProbe />
          </div>
        </div>

        <Card icon={ListChecks} title="Boundary activity" note="latest audit_log rows · live">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-widest text-stone-500">
                  <th className="pb-2 font-medium">#</th>
                  <th className="pb-2 font-medium">When</th>
                  <th className="pb-2 font-medium">Request</th>
                  <th className="pb-2 font-medium">Verdict</th>
                  <th className="pb-2 font-medium">Model · provider</th>
                  <th className="pb-2 text-right font-medium">Withheld</th>
                  <th className="pb-2 text-right font-medium">Cost</th>
                  <th className="pb-2 text-right font-medium">Time</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((r) => (
                  <tr key={String(r.id)} className="border-t border-white/5">
                    <td className="py-2 font-mono text-xs text-stone-500">{String(r.id)}</td>
                    <td className="py-2 text-xs text-stone-400">{ago(r.created_at)}</td>
                    <td className="py-2">
                      <div className="font-mono text-xs text-stone-100">{String(r.request_id)}</div>
                      <div className="text-[11px] text-stone-500">{String(r.campaign ?? "")}</div>
                    </td>
                    <td className="py-2">
                      <Verdict v={String(r.verdict)} flags={Number(r.flags)} />
                    </td>
                    <td className="py-2 text-xs text-stone-300">
                      {String(r.model_used ?? "n/a").replace(/^[a-z]+\//, "")}
                      {r.provider ? <span className="text-stone-500"> · {r.provider === "bedrock" ? "Amazon Bedrock" : String(r.provider)}</span> : null}
                      {Number(r.attempts) > 1 && <span className="ml-1 rounded bg-amber-300/10 px-1 text-[10px] text-amber-200">fallback</span>}
                    </td>
                    <td className="py-2 text-right font-mono text-xs text-stone-300">{String(r.withheld)}</td>
                    <td className="py-2 text-right font-mono text-xs text-stone-300">{r.cost == null ? "n/a" : usd(Number(r.cost))}</td>
                    <td className="py-2 text-right font-mono text-xs text-stone-400">{r.latency_ms == null ? "n/a" : `${(Number(r.latency_ms) / 1000).toFixed(1)} s`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <footer className="pb-6 text-center text-[11px] text-stone-600">
          In the real design this service runs in Northbridge&apos;s AWS account (e.g. API Gateway + Lambda in front of RDS). All data is fictional.
        </footer>
      </main>
    </div>
  );
}

function Kpi({ icon: Icon, label, value, sub }: { icon: typeof Coins; label: string; value: string; sub: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
      <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-widest text-stone-500">
        <Icon className="size-3.5" aria-hidden /> {label}
      </div>
      <div className="mt-1.5 text-2xl font-semibold text-white">{value}</div>
      <div className="mt-0.5 text-[11px] text-stone-500">{sub}</div>
    </div>
  );
}

function Card({ icon: Icon, title, note, children }: { icon: typeof Coins; title: string; note: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-white/10 bg-stone-900/60 p-5 shadow-2xl shadow-black/40 backdrop-blur">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
          <Icon className="size-4 text-orange-300" aria-hidden /> {title}
        </h2>
        <span className="text-[11px] text-stone-500">{note}</span>
      </div>
      {children}
    </section>
  );
}

function Verdict({ v, flags }: { v: string; flags: number }) {
  const tone =
    v === "pass" ? "bg-emerald-400/10 text-emerald-200 ring-emerald-400/30" : v === "fail" ? "bg-rose-500/10 text-rose-200 ring-rose-400/30" : "bg-stone-500/10 text-stone-300 ring-stone-400/30";
  return (
    <span className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold uppercase ring-1 ${tone}`}>
      {v}
      {v === "fail" && <span className="font-normal normal-case opacity-80">· {flags} flags</span>}
    </span>
  );
}
