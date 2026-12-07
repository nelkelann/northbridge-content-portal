import { ArrowUpRight } from "lucide-react";
import { PrecheckApp } from "@/components/precheck-app";

const API_CONSOLE = process.env.NORTHBRIDGE_API_URL ?? "https://northbridge-api-lime.vercel.app";

export default function Home() {
  return (
    <div className="min-h-screen">
      <nav className="border-b border-white/10 bg-slate-950/60 backdrop-blur">
        <div className="mx-auto flex max-w-[1440px] items-center gap-3 px-6 py-3">
          <div className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-sky-400 to-indigo-600 text-xs font-black text-white shadow-lg shadow-sky-900/50">
            NB
          </div>
          <div className="leading-tight">
            <div className="text-sm font-semibold text-white">Northbridge Content Portal</div>
            <div className="text-[11px] text-slate-500">Content supply chain · prototype</div>
          </div>
          <div className="ml-auto flex items-center gap-2 text-xs">
            <a
              href="/story.html"
              className="inline-flex items-center gap-1.5 rounded-full bg-white/5 px-2.5 py-1 text-slate-300 ring-1 ring-white/15 transition hover:bg-white/10"
            >
              Story deck
            </a>
            <span className="hidden items-center gap-1.5 rounded-full bg-vercel/10 px-2.5 py-1 text-sky-200 ring-1 ring-vercel/30 sm:inline-flex">
              <span className="size-1.5 rounded-full bg-vercel" /> Hosted on Vercel
            </span>
            <a
              href={API_CONSOLE}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-northbridge/10 px-2.5 py-1 text-orange-200 ring-1 ring-northbridge/30 transition hover:bg-northbridge/20"
            >
              <span className="size-1.5 rounded-full bg-northbridge" /> Northbridge API console <ArrowUpRight className="size-3" />
            </a>
          </div>
        </div>
      </nav>

      <main className="mx-auto max-w-[1440px] px-6 py-8">
        <header className="mb-8 max-w-3xl">
          <h1 className="bg-gradient-to-r from-white via-sky-100 to-sky-300 bg-clip-text text-4xl font-bold tracking-tight text-transparent">
            Compliance pre-check
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-slate-400">
            Catch problems in marketing copy <em className="text-slate-200 not-italic">before</em> it reaches formal review. The AI runs on Vercel.
            Request data, the rules library and the audit trail stay in Northbridge&apos;s cloud, which strips anything restricted before the
            model sees it.
          </p>
        </header>
        <PrecheckApp />
        <footer className="mt-12 text-center text-[11px] text-slate-600">All clients, figures and rules are fictional. Not legal or regulatory advice.</footer>
      </main>
    </div>
  );
}
