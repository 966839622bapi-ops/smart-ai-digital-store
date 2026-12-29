import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");
const [workerSource, wrangler, setup, migrationGuide, migrationOne, migrationTwo] = await Promise.all([
  read("../src/index.js"),
  read("../wrangler.toml"),
  read("../CLOUDFLARE_SETUP.md"),
  read("../migrations/README.md"),
  read("../migrations/0001_orders_and_download_tokens.sql"),
  read("../migrations/0002_one_token_per_order.sql"),
]);

test("deployment remains fail-closed in source and Wrangler configuration", () => {
  assert.match(workerSource, /const SALES_ENABLED = false/);
  assert.match(wrangler, /STORE_SALES_ENABLED\s*=\s*"false"/);
  assert.match(workerSource, /SALES_ENABLED !== true/);
});

test("Cloudflare bindings use the exact names expected by Worker code", () => {
  assert.match(wrangler, /binding\s*=\s*"PAID_FILES"/);
  assert.match(wrangler, /binding\s*=\s*"DB"/);
  assert.match(workerSource, /env\.PAID_FILES/);
  assert.match(workerSource, /env\.DB/);
});

test("unconfigured resource identifiers remain explicit placeholders", () => {
  assert.match(wrangler, /REPLACE_WITH_PRIVATE_R2_BUCKET_NAME/);
  assert.match(wrangler, /REPLACE_WITH_D1_DATABASE_NAME/);
  assert.match(wrangler, /REPLACE_WITH_D1_DATABASE_ID/);
  assert.match(setup, /replace the placeholder/i);
  assert.match(setup, /Worker has not been deployed/i);
});

test("both required D1 migrations are present and documented", () => {
  assert.match(migrationOne, /CREATE TABLE/i);
  assert.match(migrationTwo, /CREATE UNIQUE INDEX/i);
  assert.match(migrationGuide, /0001_orders_and_download_tokens\.sql/);
  assert.match(migrationGuide, /0002_one_token_per_order\.sql/);
});

test("deployment guide requires private R2 and a strict CORS origin allowlist", () => {
  assert.match(setup, /Keep public access disabled/i);
  assert.match(setup, /exact origin/i);
  assert.match(setup, /Never use.*\*/i);
  assert.match(setup, /No CORS allowlist or browser-to-Worker connection has been activated/i);
});

test("all required secret names are documented without embedding values", () => {
  for (const name of ["DOWNLOAD_SIGNING_SECRET", "RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET", "RAZORPAY_WEBHOOK_SECRET"]) {
    assert.ok(setup.includes(name), "Missing setup documentation for " + name);
    assert.ok(workerSource.includes("env." + name), "Worker does not read " + name);
  }
  assert.match(setup, /never put secret values in shell history or repository files/i);
});
