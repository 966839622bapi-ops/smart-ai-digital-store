import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const html = await readFile(new URL("../../index.html", import.meta.url), "utf8");
const singleProductIds = [
  "ai-tools-guide-2026",
  "digital-business-guide-2026",
  "online-earning-guide-2026",
  "chatgpt-odia-guide",
  "ai-digital-services-catalogue",
];

test("storefront exposes all five backend-supported single-product IDs", () => {
  for (const id of singleProductIds) {
    assert.match(html, new RegExp('data-product-id="' + id + '"'));
  }
});

test("storefront keeps the unsupported bundle clearly marked", () => {
  assert.match(html, /data-product-id="all-five-ebooks"[^>]*data-status="not-supported-yet"/);
});

test("storefront does not expose a paid checkout control", () => {
  assert.doesNotMatch(html, /checkout\.js|razorpay\.com\/v1\/checkout|\/api\/create-order|\/api\/confirm-payment/i);
  const productCards = [...html.matchAll(/<article class="card" data-product-id="[\s\S]*?<\/article>/g)].map((m) => m[0]);
  assert.equal(productCards.length, 6);
  for (const card of productCards) {
    assert.doesNotMatch(card, /<button\b|type="submit"|href="[^"]*checkout/i);
    assert.match(card, /Coming soon|ବିକ୍ରି ଆରମ୍ଭ ହୋଇନାହିଁ/);
  }
});

test("storefront clearly discloses that proposed prices are not active payment requests", () => {
  assert.match(html, /ପ୍ରସ୍ତାବିତ/);
  assert.match(html, /କୌଣସି ପେଡ୍ ଅର୍ଡର/);
  assert.match(html, /bundle checkout କିମ୍ବା ZIP delivery ସମର୍ଥିତ ନୁହେଁ/);
});
