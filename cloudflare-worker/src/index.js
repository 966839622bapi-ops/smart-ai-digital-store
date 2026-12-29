const PRODUCTS = {
  "ai-tools-guide-2026": "01_AI_Tools_Guide_2026.pdf",
  "digital-business-guide-2026": "02_Digital_Business_Guide_2026.pdf",
  "online-earning-guide-2026": "03_Online_Earning_Guide_2026.pdf",
  "chatgpt-odia-guide": "04_ChatGPT_Odia_Guide.pdf",
  "ai-digital-services-catalogue": "05_AI_Digital_Services_Catalogue.pdf",
};

const SALES_ENABLED = false; // Fail closed. Change only after payment verification is implemented and tested.

function decodeBase64Url(value) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - normalized.length % 4) % 4);
  return Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
}

async function verifyToken(token, secret) {
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [payloadPart, signaturePart] = parts;
  let payload;
  try {
    payload = JSON.parse(new TextDecoder().decode(decodeBase64Url(payloadPart)));
  } catch {
    return null;
  }

  if (!payload || typeof payload !== "object") return null;
  if (typeof payload.product !== "string" || !PRODUCTS[payload.product]) return null;
  if (!Number.isInteger(payload.exp) || payload.exp <= Math.floor(Date.now() / 1000)) return null;
  if (typeof payload.orderId !== "string" || payload.orderId.length < 6 || payload.orderId.length > 100) return null;

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"],
  );

  const signature = decodeBase64Url(signaturePart);
  const valid = await crypto.subtle.verify(
    "HMAC",
    key,
    signature,
    new TextEncoder().encode(payloadPart),
  );
  return valid ? payload : null;
}

function response(message, status) {
  return new Response(message, {
    status,
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/health" && request.method === "GET") {
      return Response.json({
        service: "SMART AI DIGITAL STORE download service",
        status: "ok",
        salesEnabled: false,
        protectedDownloads: "locked until payment verification is implemented",
      }, { headers: { "cache-control": "no-store" } });
    }

    if (url.pathname !== "/api/download" || request.method !== "GET") {
      return response("Not found", 404);
    }

    // Two independent fail-closed switches prevent accidental sales activation.
    if (SALES_ENABLED !== true || env.STORE_SALES_ENABLED !== "true") {
      return response("Paid downloads are not active yet.", 503);
    }

    if (!env.DOWNLOAD_SIGNING_SECRET || !env.PAID_FILES) {
      return response("Download service is not configured.", 503);
    }

    const token = url.searchParams.get("token");
    if (!token || token.length > 2048) return response("Invalid download link.", 401);

    let payload;
    try {
      payload = await verifyToken(token, env.DOWNLOAD_SIGNING_SECRET);
    } catch {
      return response("Invalid download link.", 401);
    }
    if (!payload) return response("Invalid or expired download link.", 401);

    // The object key is selected from this fixed allowlist, never from user input.
    const object = await env.PAID_FILES.get(PRODUCTS[payload.product]);
    if (!object) return response("File is not available.", 404);

    const headers = new Headers();
    object.writeHttpMetadata(headers);
    headers.set("content-type", "application/pdf");
    headers.set("content-disposition", `attachment; filename="${PRODUCTS[payload.product]}"`);
    headers.set("cache-control", "private, no-store");
    headers.set("x-content-type-options", "nosniff");

    return new Response(object.body, { headers });
  },
};
