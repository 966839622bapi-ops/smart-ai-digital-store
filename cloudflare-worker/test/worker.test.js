import test from "node:test";
import assert from "node:assert/strict";
import worker, { isSettlementBatchSuccessful } from "../src/index.js";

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

test("order creation is disabled", async () => {
  const response = await worker.fetch(
    new Request("https://store.example/api/create-order", { method: "POST", body: JSON.stringify({ product: "ai-tools-guide-2026" }) }),
    { STORE_SALES_ENABLED: "true" },
  );
  assert.equal(response.status, 503);
});

test("payment confirmation is disabled", async () => {
  const response = await worker.fetch(
    new Request("https://store.example/api/confirm-payment", { method: "POST", body: "{}" }),
    { STORE_SALES_ENABLED: "true" },
  );
  assert.equal(response.status, 503);
});

test("webhook processing is disabled", async () => {
  const response = await worker.fetch(
    new Request("https://store.example/api/razorpay/webhook", { method: "POST", body: "{}" }),
    { STORE_SALES_ENABLED: "true" },
  );
  assert.equal(response.status, 503);
});

test("unknown routes are not found", async () => {
  const response = await worker.fetch(new Request("https://store.example/not-a-route"), {});
  assert.equal(response.status, 404);
});


test("API remains fail-closed for repeated confirmation callbacks", async () => {
  const response = await worker.fetch(
    new Request("https://store.example/api/confirm-payment", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        razorpay_order_id: "order_existing",
        razorpay_payment_id: "pay_existing",
        razorpay_signature: "signature",
      }),
    }),
    { STORE_SALES_ENABLED: "true" },
  );
  assert.equal(response.status, 503);
});


test("settlement requires both the paid-order update and token insert", () => {
  assert.equal(isSettlementBatchSuccessful([{ meta: { changes: 1 } }, { meta: { changes: 1 } }]), true);
  assert.equal(isSettlementBatchSuccessful([{ meta: { changes: 1 } }, { meta: { changes: 0 } }]), false);
  assert.equal(isSettlementBatchSuccessful([{ meta: { changes: 0 } }, { meta: { changes: 1 } }]), false);
  assert.equal(isSettlementBatchSuccessful([]), false);
  assert.equal(isSettlementBatchSuccessful(null), false);
});
