-- Northbridge API layer schema (stand-in for the customer's system of record).
-- In the real design this database lives in Northbridge's AWS account and is
-- reachable only from their API layer. Here it is Neon Postgres.
-- Idempotent: safe to re-run.

-- Mock of Workfront requests (the work items content is produced against).
CREATE TABLE IF NOT EXISTS workfront_requests (
  id                     text PRIMARY KEY,          -- e.g. WF-10421
  title                  text NOT NULL,
  campaign               text NOT NULL,
  audience               text NOT NULL CHECK (audience IN ('retail', 'professional', 'institutional')),
  channel                text NOT NULL CHECK (channel IN ('email', 'social', 'web')),
  status                 text NOT NULL,
  owner                  text NOT NULL,
  client_name            text,                      -- RESTRICTED (see restricted_fields)
  unreleased_performance text,                      -- RESTRICTED (see restricted_fields)
  created_at             timestamptz NOT NULL DEFAULT now()
);

-- Approved-language rules library. channel = 'all' applies everywhere.
CREATE TABLE IF NOT EXISTS approved_language_rules (
  id                   text PRIMARY KEY,           -- e.g. NB-PERF-001
  channel              text NOT NULL CHECK (channel IN ('all', 'email', 'social', 'web')),
  category             text NOT NULL,              -- prohibited | required_disclosure | superlative | confidentiality | tone
  severity             text NOT NULL CHECK (severity IN ('high', 'medium', 'low')),
  rule                 text NOT NULL,
  required_text        text,                       -- exact wording for required disclosures
  approved_alternative text
);

-- DECISION: column-level restrictions are data, not code. The API layer reads
-- this registry and strips matching fields before any response leaves the
-- customer boundary, so compliance can change what is restricted without a
-- portal deploy.
CREATE TABLE IF NOT EXISTS restricted_fields (
  table_name     text NOT NULL,
  field_name     text NOT NULL,
  classification text NOT NULL,
  reason         text NOT NULL,
  PRIMARY KEY (table_name, field_name)
);

-- Value-level restrictions: terms that must never leave the boundary even if a
-- writer types them into a draft (e.g. institutional client names).
CREATE TABLE IF NOT EXISTS restricted_terms (
  term        text PRIMARY KEY,
  category    text NOT NULL,                       -- client_name | unreleased_figure
  replacement text NOT NULL
);

-- Regulatory record of every pre-check run. Written only by the API layer.
CREATE TABLE IF NOT EXISTS audit_log (
  id               bigserial PRIMARY KEY,
  created_at       timestamptz NOT NULL DEFAULT now(),
  request_id       text NOT NULL,
  draft_sha256     text NOT NULL,                  -- hash of the ORIGINAL draft (proves what was checked)
  redacted_draft   text NOT NULL,                  -- what the model actually saw
  verdict          text NOT NULL CHECK (verdict IN ('pass', 'fail', 'error')),
  flags            jsonb NOT NULL DEFAULT '[]',
  model_requested  text NOT NULL,
  model_used       text,
  latency_ms       integer,
  input_tokens     integer,
  output_tokens    integer,
  tool_calls       jsonb NOT NULL DEFAULT '[]',
  redactions       jsonb NOT NULL DEFAULT '[]'
);

-- v2: cost and routing attribution per run (Finance can join cost to campaign via request_id).
ALTER TABLE audit_log ADD COLUMN IF NOT EXISTS cost_usd       numeric(12, 7);
ALTER TABLE audit_log ADD COLUMN IF NOT EXISTS provider       text;
ALTER TABLE audit_log ADD COLUMN IF NOT EXISTS model_attempts jsonb NOT NULL DEFAULT '[]';
ALTER TABLE audit_log ADD COLUMN IF NOT EXISTS generation_ids text[] NOT NULL DEFAULT '{}';
