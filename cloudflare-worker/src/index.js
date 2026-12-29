import { verifyCheckoutSignature, verifyWebhookSignature, matchesCapturedPayment } from "./razorpay.js";

const PRODUCTS = {
  "ai-tools-guide-2026": { file: "01_AI_Tools_Guide_2026.pdf", amount: 4900 },
  "digital-business-guide-2026": { file: "02_Digital_Business_Guide_2026.pdf", amount: 4900 },
  "online-earning-guide-2026": { file: "03_Online_Earning_Guide_2026.pdf", amount: 4900 },
  "chatgpt-odia-guide": { file: "04_ChatGPT_Odia_Guide.pdf", amount: 4900 },
  "ai-digital-services-catalogue": { file: "05_AI_Digital_Services_Catalogue.pdf", amount: 4900 },
};

const SALES_ENABLED = false; // Keep false until account setup and full end-to-end tests are complete.
const TOKEN_TTL_SECONDS = 15 * 60;

// D1 batch must update the order and insert exactly one download token.
export function isSettlementBatchSuccessful(results) {
  return Boolean(results?.[0]?.meta?.changes && results?.[1]?.meta?.changes);
}

function json(data, status = 200) {
  return Response.json(data, {
    status,
    headers: { "cache-control": "no-store", "x-content-type-options": "nosniff" },
  });
}

function text(message, status) {
  return new Response(message, {
    status,
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });
}

function toBase64Url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(value) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - normalized.length % 4) % 4);
  return Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
}

async function sha256Hex(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function signToken(payload, secret) {
  const body = toBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(body));
  return body + "." + toBase64Url(new Uint8Array(sig));
}

async function verifyToken(token, secret) {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  let payload;
  try {
    payload = JSON.parse(new TextDecoder().decode(fromBase64Url(parts[0])));
  } catch { return null; }
  if (!payload || !PRODUCTS[payload.product] || typeof payload.orderId !== "string" ||
      typeof payload.tokenId !== "string" || !Number.isInteger(payload.exp) ||
      payload.exp <= Math.floor(Date.now() / 1000)) return null;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  const valid = await crypto.subtle.verify("HMAC", key, fromBase64Url(parts[1]), new TextEncoder().encode(parts[0]));
  return valid ? payload : null;
}

async function razorpayRequest(path, env, method = "GET", body) {
  const credentials = btoa(env.RAZORPAY_KEY_ID + ":" + env.RAZORPAY_KEY_SECRET);
  const response = await fetch("https://api.razorpay.com/v1" + path, {
    method,
    headers: {
      authorization: "Basic " + credentials,
      ...(body ? { "content-type": "application/json" } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error("Payment provider request failed");
  return data;
}

function randomId(prefix) {
  return prefix + crypto.randomUUID().replace(/-/g, "");
}

async function createOrder(request, env) {
  let body;
  try { body = await request.json(); } catch { return json({ error: "Invalid JSON" }, 400); }
  const product = body?.product;
  if (typeof product !== "string" || !PRODUCTS[product]) return json({ error: "Unknown product" }, 400);
  if (!env.DB || !env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) return json({ error: "Payment service is not configured" }, 503);

  const internalId = randomId("ord_");
  try {
    const providerOrder = await razorpayRequest("/orders", env, "POST", {
      amount: PRODUCTS[product].amount,
      currency: "INR",
      receipt: internalId,
      notes: { internal_order_id: internalId, product_id: product },
    });
    await env.DB.prepare(
      "INSERT INTO orders (order_id, provider, provider_order_id, product_id, amount_paise, currency, payment_status) VALUES (?, 'razorpay', ?, ?, ?, 'INR', 'created')",
    ).bind(internalId, providerOrder.id, product, PRODUCTS[product].amount).run();
    return json({ orderId: providerOrder.id, amount: PRODUCTS[product].amount, currency: "INR", keyId: env.RAZORPAY_KEY_ID, internalOrderId: internalId });
  } catch {
    return json({ error: "Could not create payment order" }, 502);
  }
}

async function handleWebhook(request, env) {
  if (!env.RAZORPAY_WEBHOOK_SECRET || !env.DB) return text("Webhook is not configured", 503);
  const rawBody = await request.text();
  if (rawBody.length > 256_000) return text("Payload too large", 413);
  const signature = request.headers.get("x-razorpay-signature") || "";
  if (!await verifyWebhookSignature({ rawBody, signature, webhookSecret: env.RAZORPAY_WEBHOOK_SECRET })) return text("Invalid webhook signature", 401);

  let event;
  try { event = JSON.parse(rawBody); } catch { return text("Invalid webhook JSON", 400); }
  if (event.event !== "payment.captured") return json({ received: true, ignored: true });

  const payment = event.payload?.payment?.entity;
  if (!payment?.id || !payment?.order_id || payment.status !== "captured" || !Number.isInteger(payment.amount) || payment.currency !== "INR") return text("Invalid payment event", 400);

  const order = await env.DB.prepare(
    "SELECT order_id, amount_paise, currency FROM orders WHERE provider_order_id = ? AND provider = 'razorpay'",
  ).bind(payment.order_id).first();
  if (!order || !matchesCapturedPayment(payment, order, payment.order_id)) return text("Order mismatch", 409);

  const update = await env.DB.prepare(
    "UPDATE orders SET payment_status = 'paid', provider_payment_id = ?, paid_at = COALESCE(paid_at, strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) WHERE order_id = ? AND amount_paise = ? AND (payment_status IN ('created','authorized') OR (payment_status = 'paid' AND provider_payment_id = ?))",
  ).bind(payment.id, order.order_id, payment.amount, payment.id).run();
  if (!update.meta?.changes) return text("Payment conflicts with the current order state", 409);
  return json({ received: true });
}

async function confirmPayment(request, env) {
  if (!env.DB || !env.RAZORPAY_KEY_SECRET || !env.RAZORPAY_KEY_ID || !env.DOWNLOAD_SIGNING_SECRET) return json({ error: "Payment confirmation is not configured" }, 503);
  let body;
  try { body = await request.json(); } catch { return json({ error: "Invalid JSON" }, 400); }
  const { razorpay_order_id: providerOrderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = body || {};
  if (![providerOrderId, paymentId, signature].every((v) => typeof v === "string" && v.length > 0 && v.length <= 200)) return json({ error: "Missing payment confirmation fields" }, 400);
  if (!await verifyCheckoutSignature({ orderId: providerOrderId, paymentId, signature, keySecret: env.RAZORPAY_KEY_SECRET })) return json({ error: "Invalid payment signature" }, 401);

  const order = await env.DB.prepare(
    "SELECT order_id, product_id, amount_paise, currency, payment_status FROM orders WHERE provider_order_id = ? AND provider = 'razorpay'",
  ).bind(providerOrderId).first();
  if (!order) return json({ error: "Order not found" }, 404);

  let payment;
  try { payment = await razorpayRequest("/payments/" + encodeURIComponent(paymentId), env); }
  catch { return json({ error: "Could not verify payment with provider" }, 502); }
  if (payment.order_id !== providerOrderId || payment.status !== "captured" ||
      payment.amount !== order.amount_paise || payment.currency !== order.currency) {
    return json({ error: "Payment is not captured or order details do not match" }, 409);
  }

  // Issue at most one download token per order. Prepare the token first,
  // then atomically mark the order paid AND insert its token in one D1 batch.
  // If token insertion fails (including a concurrent callback hitting the
  // unique index), D1 rolls back the paid-state update as well.
  const existingToken = await env.DB.prepare(
    "SELECT token_id FROM download_tokens WHERE order_id = ? LIMIT 1",
  ).bind(order.order_id).first();
  if (existingToken) return json({ error: "A download link has already been issued for this order" }, 409);

  const tokenId = randomId("tok_");
  const expiresAt = Math.floor(Date.now() / 1000) + TOKEN_TTL_SECONDS;
  const token = await signToken({ tokenId, orderId: order.order_id, product: order.product_id, exp: expiresAt }, env.DOWNLOAD_SIGNING_SECRET);
  const tokenHash = await sha256Hex(token);
  const markPaid = env.DB.prepare(
    "UPDATE orders SET payment_status = 'paid', provider_payment_id = ?, paid_at = COALESCE(paid_at, strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) WHERE order_id = ? AND amount_paise = ? AND (payment_status IN ('created','authorized') OR (payment_status = 'paid' AND provider_payment_id = ?))",
  ).bind(paymentId, order.order_id, payment.amount, paymentId);
  const insertToken = env.DB.prepare(
    "INSERT INTO download_tokens (token_id, order_id, product_id, token_hash, expires_at, max_downloads) SELECT ?, order_id, product_id, ?, ?, ?, 3 FROM orders WHERE order_id = ? AND payment_status = 'paid' AND provider_payment_id = ?",
  ).bind(tokenId, tokenHash, expiresAt, order.order_id, paymentId);
  try {
    const results = await env.DB.batch([markPaid, insertToken]);
    if (!isSettlementBatchSuccessful(results)) {
      // A zero-row token insert must never be reported as a successful settlement.
      // The INSERT ... SELECT is constrained to the exact paid order/payment pair.
      return json({ error: "Payment conflicts with the current order state or token could not be issued" }, 409);
    }
  } catch {
    // D1 batch is transactional: a failed insert does not leave an order
    // marked paid without the corresponding download-token record.
    return json({ error: "Could not issue the download link; contact store support before retrying" }, 503);
  }

  return json({ paid: true, downloadUrl: "/api/download?token=" + encodeURIComponent(token), expiresAt });
}

async function deliverDownload(request, env) {
  if (!env.DOWNLOAD_SIGNING_SECRET || !env.DB || !env.PAID_FILES) return text("Download service is not configured", 503);
  const token = new URL(request.url).searchParams.get("token");
  if (!token || token.length > 2048) return text("Invalid download link", 401);
  const payload = await verifyToken(token, env.DOWNLOAD_SIGNING_SECRET).catch(() => null);
  if (!payload) return text("Invalid or expired download link", 401);

  const tokenHash = await sha256Hex(token);
  const row = await env.DB.prepare(
    "SELECT t.token_id, t.order_id, t.product_id, t.expires_at, t.max_downloads, t.download_count, t.revoked_at, o.payment_status FROM download_tokens t JOIN orders o ON o.order_id = t.order_id WHERE t.token_id = ? AND t.token_hash = ?",
  ).bind(payload.tokenId, tokenHash).first();
  if (!row || row.order_id !== payload.orderId || row.product_id !== payload.product ||
      row.payment_status !== "paid" || row.revoked_at || row.expires_at <= Math.floor(Date.now() / 1000) ||
      row.download_count >= row.max_downloads) return text("Download link is invalid or has expired", 403);

  const object = await env.PAID_FILES.get(PRODUCTS[row.product_id].file);
  if (!object) return text("File is not available", 404);

  const update = await env.DB.prepare(
    "UPDATE download_tokens SET download_count = download_count + 1 WHERE token_id = ? AND token_hash = ? AND download_count < max_downloads AND expires_at > ? AND revoked_at IS NULL",
  ).bind(row.token_id, tokenHash, Math.floor(Date.now() / 1000)).run();
  if (!update.meta?.changes) return text("Download limit reached", 403);

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("content-type", "application/pdf");
  headers.set("content-disposition", 'attachment; filename="' + PRODUCTS[row.product_id].file + '"');
  headers.set("cache-control", "private, no-store");
  headers.set("x-content-type-options", "nosniff");
  return new Response(object.body, { headers });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/health" && request.method === "GET") {
      return json({ service: "SMART AI DIGITAL STORE", status: "ok", salesEnabled: false });
    }

    if (url.pathname.startsWith("/api/") && SALES_ENABLED !== true) return text("Store payments and downloads are not active yet.", 503);
    if (url.pathname === "/api/create-order" && request.method === "POST") return createOrder(request, env);
    if (url.pathname === "/api/razorpay/webhook" && request.method === "POST") return handleWebhook(request, env);
    if (url.pathname === "/api/confirm-payment" && request.method === "POST") return confirmPayment(request, env);
    if (url.pathname === "/api/download" && request.method === "GET") return deliverDownload(request, env);
    return text("Not found", 404);
  },
};
