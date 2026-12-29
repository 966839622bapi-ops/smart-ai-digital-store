import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/index.js";

test("health endpoint reports sales disabled", async () => {
  const response = await worker.fetch(new Request("https://store.example/api/health"), {});
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.status, "ok");
  assert.equal(body.salesEnabled, false);
});

test("download endpoint remains disabled even when environment flag is true", async () => {
  const response = await worker.fetch(
    new Request("https://store.example/api/download?token=not-a-real-token"),
    { STORE_SALES_ENABLED: "true", DOWNLOAD_SIGNING_SECRET: "test-secret", PAID_FILES: {} },
  );
  assert.equal(response.status, 503);
  assert.match(await response.text(), /not active/i);
});

test("unknown routes are not found", async () => {
  const response = await worker.fetch(new Request("https://store.example/not-a-route"), {});
  assert.equal(response.status, 404);
});
