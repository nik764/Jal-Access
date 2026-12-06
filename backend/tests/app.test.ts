import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import app from "../src/app.js";

test("Express API exposes health and protects user data routes", async () => {
  const server = app.listen(0);
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const baseUrl = `http://127.0.0.1:${address.port}`;

  try {
    const rootResponse = await fetch(baseUrl);
    assert.equal(rootResponse.status, 200);
    const rootBody = await rootResponse.json() as { name?: unknown; status?: unknown; health?: unknown };
    assert.equal(rootBody.name, "Jal Access API");
    assert.equal(rootBody.status, "ok");
    assert.equal(rootBody.health, "/api/health");

    const healthResponse = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthResponse.status, 200);
    const healthBody = await healthResponse.json() as { status?: unknown };
    assert.equal(healthBody.status, "ok");

    const protectedResponse = await fetch(`${baseUrl}/api/bookings`);
    assert.ok([401, 503].includes(protectedResponse.status));

    const missingRoute = await fetch(`${baseUrl}/api/not-a-route`);
    assert.equal(missingRoute.status, 404);
  } finally {
    server.close();
    await once(server, "close");
  }
});

test("Express API rejects browser requests from unconfigured origins", async () => {
  const server = app.listen(0);
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");

  try {
    const response = await fetch(`http://127.0.0.1:${address.port}/api/health`, {
      method: "OPTIONS",
      headers: {
        Origin: "https://not-allowed.example",
        "Access-Control-Request-Method": "GET",
      },
    });
    assert.equal(response.status, 403);
    assert.equal(response.headers.get("access-control-allow-origin"), null);
  } finally {
    server.close();
    await once(server, "close");
  }
});
