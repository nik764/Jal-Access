import { createHmac, timingSafeEqual } from "node:crypto";

export function verifyPaymentSignature(orderId: string, paymentId: string, signature: string, secret: string): boolean {
  return verifyHmac(`${orderId}|${paymentId}`, signature, secret);
}

export function verifyWebhookSignature(rawBody: string, signature: string, secret: string): boolean {
  return verifyHmac(rawBody, signature, secret);
}

function verifyHmac(raw: string, signature: string, secret: string): boolean {
  if (!/^[a-f0-9]{64}$/i.test(signature)) return false;
  const expected = createHmac("sha256", secret).update(raw).digest();
  const supplied = Buffer.from(signature, "hex");
  return expected.length === supplied.length && timingSafeEqual(expected, supplied);
}
