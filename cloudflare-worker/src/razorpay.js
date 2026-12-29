function toHex(buffer) {
  return [...new Uint8Array(buffer)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function hmacSha256Hex(secret, message) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return toHex(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message)));
}

function constantTimeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

// Razorpay Checkout signature: HMAC-SHA256(order_id + "|" + payment_id, key_secret).
export async function verifyCheckoutSignature({ orderId, paymentId, signature, keySecret }) {
  if (![orderId, paymentId, signature, keySecret].every((v) => typeof v === "string" && v.length > 0)) return false;
  const expected = await hmacSha256Hex(keySecret, `${orderId}|${paymentId}`);
  return constantTimeEqual(expected, signature.toLowerCase());
}

// Razorpay webhook signature: HMAC-SHA256 of the exact, unmodified raw request body.
export async function verifyWebhookSignature({ rawBody, signature, webhookSecret }) {
  if (typeof rawBody !== "string" || typeof signature !== "string" || typeof webhookSecret !== "string" || !signature || !webhookSecret) return false;
  const expected = await hmacSha256Hex(webhookSecret, rawBody);
  return constantTimeEqual(expected, signature.toLowerCase());
}


// A captured event must match the exact local order before it can mark an order paid.
export function matchesCapturedPayment(payment, order, providerOrderId) {
  return Boolean(
    payment && order &&
    typeof payment.id === "string" && payment.id.length > 0 &&
    payment.status === "captured" &&
    payment.order_id === providerOrderId &&
    Number.isInteger(payment.amount) &&
    payment.amount === order.amount_paise &&
    payment.currency === "INR" &&
    order.currency === "INR"
  );
}
