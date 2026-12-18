import crypto from "crypto";

export async function sendFinanceEvent(body: {
  eventType: string;
  externalId: string;
  amount?: number;
  description?: string;
  category?: string;
  occurredAt?: string;
  [key: string]: unknown;
}): Promise<{ ok: boolean; message?: string }> {
  const baseUrl = (process.env.HAMA_FINANCE_URL || "").replace(/\/$/, "");
  const keyId = process.env.HAMA_FINANCE_KEY_ID || "";
  const secret = process.env.HAMA_FINANCE_SECRET || "";
  if (!baseUrl || !keyId || !secret) {
    console.warn("[hama-finance] not configured");
    return { ok: false, message: "not configured" };
  }
  const payload = { ...body, occurredAt: body.occurredAt || new Date().toISOString() };
  const rawBody = JSON.stringify(payload);
  const timestamp = String(Math.floor(Date.now() / 1000));
  const signature = crypto.createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex");
  try {
    const res = await fetch(`${baseUrl}/api/integrations/events`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Hama-Key-Id": keyId,
        "X-Hama-Timestamp": timestamp,
        "X-Hama-Signature": signature,
      },
      body: rawBody,
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, message: data.message || data.error };
  } catch (e) {
    console.error("[hama-finance]", e);
    return { ok: false, message: "network" };
  }
}

export function notifyConstructionPayment(id: string, amount: number, description: string) {
  return sendFinanceEvent({
    eventType: "payment_confirmed",
    externalId: id,
    amount,
    description,
    category: "Construction",
  });
}
