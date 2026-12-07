"use client";

import { useCallback, useRef, useState } from "react";
import type { Governance, PrecheckEvent, Redaction, Stage } from "@/lib/events";
import { applyFix } from "@/lib/highlight";
import { MODEL_OPTIONS, type ModelId, type ProviderPolicy } from "@/lib/models";
import { SAMPLES } from "@/lib/samples";
import type { PrecheckResult } from "@/lib/schema";
import { BoundaryTrace, type StageState } from "./boundary-trace";
import { DraftWorkspace } from "./draft-workspace";
import { GovernancePanel } from "./governance-panel";
import { RunControls } from "./run-controls";
import { ScenarioPicker } from "./scenario-picker";
import { VerdictCard } from "./verdict-card";

export type Phase = "idle" | "running" | "done" | "error";

const IDLE: Record<Stage, StageState> = {
  redact: { status: "idle" },
  model: { status: "idle" },
  getRequestContext: { status: "idle" },
  getApprovedLanguage: { status: "idle" },
  audit: { status: "idle" },
};

export function PrecheckApp() {
  const [sampleKey, setSampleKey] = useState<string | null>(null);
  const [requestId, setRequestId] = useState(SAMPLES[0].requestId);
  const [draft, setDraft] = useState(SAMPLES[0].draft);
  const [phase, setPhase] = useState<Phase>("idle");
  const [stages, setStages] = useState(IDLE);
  const [context, setContext] = useState<Record<string, unknown> | null>(null);
  const [data, setData] = useState<{ result: PrecheckResult; governance: Governance } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeFlag, setActiveFlag] = useState<number | null>(null);
  const [applied, setApplied] = useState<Set<number>>(new Set());
  const [tab, setTab] = useState<"edit" | "review">("edit");
  const [editedSinceRun, setEditedSinceRun] = useState(false);
  const [model, setModel] = useState<ModelId>(MODEL_OPTIONS[0].id);
  const [policy, setPolicy] = useState<ProviderPolicy>("bedrock-only");
  const [outage, setOutage] = useState(false);
  const runId = useRef(0);
  const opts = useRef({ model, providerPolicy: policy, simulateOutage: outage });
  opts.current = { model, providerPolicy: policy, simulateOutage: outage };

  const run = useCallback(async (id: string, text: string) => {
    const mine = ++runId.current;
    setPhase("running");
    setStages(IDLE);
    setContext(null);
    setData(null);
    setError(null);
    setActiveFlag(null);
    setApplied(new Set());
    setEditedSinceRun(false);

    const handle = (e: PrecheckEvent) => {
      if (mine !== runId.current) return; // a newer run superseded this one
      if (e.type === "stage") {
        setStages((s) => ({
          ...s,
          [e.stage]:
            e.status === "start"
              ? { status: "running" }
              : { status: e.status, durationMs: e.durationMs, detail: e.detail, redactions: e.redactions as Redaction[] | undefined },
        }));
      } else if (e.type === "context") {
        setContext(e.request);
      } else if (e.type === "result") {
        setData({ result: e.result, governance: e.governance });
        setPhase("done");
        setTab("review");
      } else if (e.type === "error") {
        setError(e.message);
        setPhase("error");
      }
    };

    try {
      const res = await fetch("/api/precheck", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ requestId: id, draft: text, ...opts.current }),
      });
      if (!res.ok || !res.body) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? `Request failed (${res.status})`);
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let nl;
        while ((nl = buffer.indexOf("\n")) >= 0) {
          const line = buffer.slice(0, nl).trim();
          buffer = buffer.slice(nl + 1);
          if (line) handle(JSON.parse(line));
        }
      }
    } catch (e) {
      if (mine !== runId.current) return;
      setError(e instanceof Error ? e.message : String(e));
      setPhase("error");
    }
  }, []);

  function pickSample(key: string) {
    const s = SAMPLES.find((x) => x.key === key)!;
    setSampleKey(key);
    setRequestId(s.requestId);
    setDraft(s.draft);
    setTab("edit");
    // DECISION: one click loads AND runs, so a reviewer gets a result without a second step.
    void run(s.requestId, s.draft);
  }

  function editDraft(text: string) {
    setDraft(text);
    setSampleKey(null);
    setEditedSinceRun(true);
  }

  function fix(index: number) {
    if (!data) return;
    const next = applyFix(draft, data.result.flags[index]);
    if (next == null) return;
    setDraft(next);
    setApplied((a) => new Set(a).add(index));
    setEditedSinceRun(true);
    setSampleKey(null);
  }

  function fixAll() {
    if (!data) return;
    let next = draft;
    const done = new Set(applied);
    data.result.flags.forEach((f, i) => {
      if (done.has(i)) return;
      const out = applyFix(next, f);
      if (out != null) {
        next = out;
        done.add(i);
      }
    });
    setDraft(next);
    setApplied(done);
    setEditedSinceRun(true);
    setTab("edit");
  }

  const running = phase === "running";

  return (
    <div className="space-y-6">
      <ScenarioPicker active={sampleKey} disabled={running} onPick={pickSample} />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <DraftWorkspace
          requestId={requestId}
          onRequestId={(id) => {
            setRequestId(id);
            setSampleKey(null);
          }}
          draft={draft}
          onDraft={editDraft}
          tab={tab}
          onTab={setTab}
          context={context}
          data={data}
          activeFlag={activeFlag}
          onFlag={setActiveFlag}
          running={running}
          editedSinceRun={editedSinceRun}
          appliedCount={applied.size}
          onRun={() => run(requestId, draft)}
          controls={
            <RunControls
              model={model}
              onModel={setModel}
              policy={policy}
              onPolicy={setPolicy}
              outage={outage}
              onOutage={setOutage}
              disabled={running}
            />
          }
        />

        <div className="space-y-6">
          <BoundaryTrace phase={phase} stages={stages} />
          {error && (
            <div className="rise rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">{error}</div>
          )}
          {data && (
            <VerdictCard
              result={data.result}
              activeFlag={activeFlag}
              applied={applied}
              draft={draft}
              onFlag={(i) => {
                setActiveFlag(i);
                setTab("review");
              }}
              onFix={fix}
              onFixAll={fixAll}
            />
          )}
        </div>
      </div>

      {data && <GovernancePanel g={data.governance} />}
    </div>
  );
}
