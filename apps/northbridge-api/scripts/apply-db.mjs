// Applies db/schema.sql then db/seed.sql to DATABASE_URL. Both files are idempotent.
// Usage (from apps/northbridge-api): vercel env pull .env.local && node --env-file=.env.local scripts/apply-db.mjs
import { readFile } from "node:fs/promises";
import { Pool } from "@neondatabase/serverless";

// DECISION: use Neon's own driver (WebSocket Pool, which accepts multi-statement SQL)
// instead of psql, so setup needs nothing beyond Node and works with any local libpq.
const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set");

const pool = new Pool({ connectionString: url });
try {
  for (const file of ["schema.sql", "seed.sql"]) {
    await pool.query(await readFile(new URL(`../../../db/${file}`, import.meta.url), "utf8"));
    console.log(`applied db/${file}`);
  }
  const { rows } = await pool.query(`SELECT
    (SELECT count(*) FROM workfront_requests) AS requests,
    (SELECT count(*) FROM approved_language_rules) AS rules,
    (SELECT count(*) FROM restricted_fields) AS restricted_fields,
    (SELECT count(*) FROM restricted_terms) AS restricted_terms,
    (SELECT count(*) FROM audit_log) AS audit_rows`);
  console.log(rows[0]);
} finally {
  await pool.end();
}
