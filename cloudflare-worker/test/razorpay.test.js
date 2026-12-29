import test from "node:test";
import assert from "node:assert/strict";
import { verifyCheckoutSignature, verifyWebhookSignature, matchesCapturedPayment } from "../src/razorpay.js";

async function sign(secret, message) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), {name:"HMAC",hash:"SHA-256"}, false, ["sign"]);
  const bytes = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message)));
  return [...bytes].map((b)=>b.toString(16).padStart(2,"0")).join("");
}

test("accepts a valid Razorpay checkout signature", async () => {
  const sig = await sign("test-secret", "order_123|pay_456");
  assert.equal(await verifyCheckoutSignature({orderId:"order_123",paymentId:"pay_456",signature:sig,keySecret:"test-secret"}), true);
});

test("rejects altered checkout payment details", async () => {
  const sig = await sign("test-secret", "order_123|pay_456");
  assert.equal(await verifyCheckoutSignature({orderId:"order_123",paymentId:"pay_other",signature:sig,keySecret:"test-secret"}), false);
});

test("accepts webhook signature for exact raw body", async () => {
  const body = '{"event":"payment.captured"}';
  const sig = await sign("webhook-secret", body);
  assert.equal(await verifyWebhookSignature({rawBody:body,signature:sig,webhookSecret:"webhook-secret"}), true);
});

test("rejects webhook signature if raw body changes", async () => {
  const body = '{"event":"payment.captured"}';
  const sig = await sign("webhook-secret", body);
  assert.equal(await verifyWebhookSignature({rawBody:body+" ",signature:sig,webhookSecret:"webhook-secret"}), false);
});


test("accepts only a captured payment matching the local order", () => {
  const order = { amount_paise: 4900, currency: "INR" };
  const payment = { id: "pay_123", order_id: "order_123", amount: 4900, currency: "INR", status: "captured" };
  assert.equal(matchesCapturedPayment(payment, order, "order_123"), true);
  assert.equal(matchesCapturedPayment({ ...payment, status: "authorized" }, order, "order_123"), false);
  assert.equal(matchesCapturedPayment({ ...payment, amount: 1 }, order, "order_123"), false);
  assert.equal(matchesCapturedPayment({ ...payment, order_id: "order_other" }, order, "order_123"), false);
});
