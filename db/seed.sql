-- Mock data. All names, figures and IDs are fictional.
-- Idempotent: upserts, so re-running resets the seed rows without touching audit_log.

INSERT INTO workfront_requests (id, title, campaign, audience, channel, status, owner, client_name, unreleased_performance) VALUES
  ('WF-10421', 'Global Income Fund — quarterly investor email', 'Global Income Fund Q1 2027', 'retail', 'email', 'In copy', 'A. Writer', NULL, NULL),
  ('WF-10422', 'Global Income Fund — LinkedIn launch post', 'Global Income Fund Q1 2027', 'retail', 'social', 'In copy', 'A. Writer', NULL, 'Q4 2026 net return 9.4% (embargoed until 2027-01-20)'),
  ('WF-10423', 'Sustainable Equity Fund — landing page hero', 'Sustainable Equity Europe relaunch', 'retail', 'web', 'In copy', 'B. Writer', NULL, NULL),
  ('WF-10424', 'Infrastructure mandate win — institutional newsletter', 'Institutional newsletter Jan 2027', 'institutional', 'email', 'In copy', 'C. Writer', 'Halvorsen Pension Trust', 'Mandate size GBP 1.2bn; Q4 2026 net return 11.2% (embargoed until 2027-01-15)')
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title, campaign = EXCLUDED.campaign, audience = EXCLUDED.audience,
  channel = EXCLUDED.channel, status = EXCLUDED.status, owner = EXCLUDED.owner,
  client_name = EXCLUDED.client_name, unreleased_performance = EXCLUDED.unreleased_performance;

INSERT INTO approved_language_rules (id, channel, category, severity, rule, required_text, approved_alternative) VALUES
  ('NB-PERF-001', 'all', 'prohibited', 'high',
   'Never promise, guarantee or imply certainty of returns, income or capital protection (e.g. "guaranteed returns", "risk-free", "can''t lose").',
   NULL, 'Describe the objective instead: "The fund aims to deliver an income of X% a year, although this is not guaranteed."'),
  ('NB-PERF-002', 'all', 'required_disclosure', 'high',
   'Any reference to past performance must be accompanied by the past-performance warning.',
   'Past performance is not a reliable indicator of future results.', NULL),
  ('NB-RISK-001', 'all', 'required_disclosure', 'high',
   'All retail-audience communications must carry the capital-at-risk warning.',
   'The value of investments and the income from them can go down as well as up, and investors may not get back the amount invested.', NULL),
  ('NB-SUP-001', 'all', 'superlative', 'medium',
   'No unsubstantiated superlatives or rankings ("best", "#1", "leading", "unbeatable", "top-performing") unless a named, dated third-party source is cited.',
   NULL, 'Use a factual, sourced claim (e.g. "Rated Gold by [Rating agency], March 2026") or neutral language ("a fund designed to...").'),
  ('NB-TONE-001', 'all', 'tone', 'low',
   'Avoid pressure or urgency language ("act now", "don''t miss out", "last chance").',
   NULL, 'Use neutral calls to action such as "Find out more".'),
  ('NB-CONF-001', 'all', 'confidentiality', 'high',
   'Do not name institutional clients or disclose mandate details or unreleased figures without written consent from Legal. Redacted placeholders such as [REDACTED:CLIENT] indicate the writer referenced restricted information.',
   NULL, 'Refer generically: "a UK pension scheme".'),
  ('NB-EML-001', 'email', 'required_disclosure', 'medium',
   'Emails must identify the issuing entity.',
   'Issued by Northbridge Capital Management Ltd, authorised and regulated by the Financial Conduct Authority.', NULL),
  ('NB-SOC-001', 'social', 'required_disclosure', 'medium',
   'Social posts must link to the full risk disclosures.',
   'Capital at risk. Full disclosures: northbridge.example/risk', NULL),
  ('NB-WEB-001', 'web', 'superlative', 'low',
   'Web headlines must not use comparative claims against named competitors.',
   NULL, NULL)
ON CONFLICT (id) DO UPDATE SET
  channel = EXCLUDED.channel, category = EXCLUDED.category, severity = EXCLUDED.severity,
  rule = EXCLUDED.rule, required_text = EXCLUDED.required_text,
  approved_alternative = EXCLUDED.approved_alternative;

INSERT INTO restricted_fields (table_name, field_name, classification, reason) VALUES
  ('workfront_requests', 'client_name', 'confidential-client', 'Institutional client identity — client consent required'),
  ('workfront_requests', 'unreleased_performance', 'mnpi', 'Unreleased performance figures — embargoed, potential MNPI')
ON CONFLICT (table_name, field_name) DO UPDATE SET
  classification = EXCLUDED.classification, reason = EXCLUDED.reason;

INSERT INTO restricted_terms (term, category, replacement) VALUES
  ('Halvorsen Pension Trust', 'client_name', '[REDACTED:CLIENT]'),
  ('Halvorsen', 'client_name', '[REDACTED:CLIENT]'),
  ('Aldermoor Insurance', 'client_name', '[REDACTED:CLIENT]'),
  ('11.2%', 'unreleased_figure', '[REDACTED:FIGURE]'),
  ('9.4%', 'unreleased_figure', '[REDACTED:FIGURE]')
ON CONFLICT (term) DO UPDATE SET
  category = EXCLUDED.category, replacement = EXCLUDED.replacement;
