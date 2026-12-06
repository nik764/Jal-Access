import test from "node:test";
import assert from "node:assert/strict";
import { isDate, isPricingKind, isTime, isUuid, isValidTimeRange } from "../src/validation.js";
import { verifyPaymentSignature, verifyWebhookSignature } from "../src/payment-signature.js";
import { createHmac } from "node:crypto";

test("validates UUIDs, dates, pricing types, and time ranges", () => {
  assert.equal(isUuid("c0a80123-4567-489a-9abc-123456789abc"), true);
  assert.equal(isUuid("not-a-uuid"), false);
  assert.equal(isDate("2026-02-28"), true);
  assert.equal(isDate("2026-02-30"), false);
  assert.equal(isTime("24:00"), false);
  assert.equal(isPricingKind("area"), true);
  assert.equal(isPricingKind("free"), false);
  assert.equal(isValidTimeRange("08:00", "09:00"), true);
  assert.equal(isValidTimeRange("09:00", "08:00"), false);
});

test("checks payment and raw-webhook signatures in constant time", () => {
  const secret = "local-test-secret";
  const orderId = "order_test";
  const paymentId = "pay_test";
  const signature = createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest("hex");
  assert.equal(verifyPaymentSignature(orderId, paymentId, signature, secret), true);
  assert.equal(verifyPaymentSignature(orderId, "another-payment", signature, secret), false);

  const raw = '{"event":"payment.captured"}';
  const webhookSignature = createHmac("sha256", secret).update(raw).digest("hex");
  assert.equal(verifyWebhookSignature(raw, webhookSignature, secret), true);
  assert.equal(verifyWebhookSignature(`${raw} `, webhookSignature, secret), false);
});
