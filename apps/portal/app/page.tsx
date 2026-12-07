import { Precheck } from "@/components/precheck";

export default function Home() {
  return (
    <main className="mx-auto max-w-7xl p-6 lg:p-10">
      <header className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-indigo-600">
          Northbridge Capital · Content supply chain portal · prototype
        </p>
        <h1 className="mt-1 text-2xl font-bold">Compliance pre-check</h1>
        <p className="mt-2 max-w-3xl text-sm text-slate-600">
          Check a draft against Northbridge&apos;s approved-language rules before it goes to formal review. The
          portal (on Vercel) runs the AI. Request data, rules and the audit trail stay behind Northbridge&apos;s API
          layer, which strips restricted fields before anything reaches the model. All data is fictional.
        </p>
      </header>
      <Precheck />
    </main>
  );
}
