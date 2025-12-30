import { describe, test, expect } from "bun:test";
import { Hono } from "hono";
import { health } from "../src/routes/health";

/**
 * Tests for health check endpoint
 */

describe("health endpoint", () => {
  test("GET /health returns 200 with status ok", async () => {
    const app = new Hono();
    app.route("/health", health);

    const res = await app.request("/health");
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.status).toBe("ok");
  });

  test("GET /health returns valid ISO timestamp", async () => {
    const app = new Hono();
    app.route("/health", health);

    const beforeRequest = new Date();
    const res = await app.request("/health");
    const afterRequest = new Date();

    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.timestamp).toBeDefined();

    // Verify timestamp is valid ISO format
    const timestamp = new Date(body.timestamp);
    expect(timestamp.toISOString()).toBe(body.timestamp);

    // Verify timestamp is within the request window
    expect(timestamp.getTime()).toBeGreaterThanOrEqual(beforeRequest.getTime());
    expect(timestamp.getTime()).toBeLessThanOrEqual(afterRequest.getTime());
  });

  test("GET /health returns JSON content type", async () => {
    const app = new Hono();
    app.route("/health", health);

    const res = await app.request("/health");
    expect(res.headers.get("content-type")).toContain("application/json");
  });

  test("GET /health does not require authentication", async () => {
    // This test verifies the endpoint works without any auth headers
    const app = new Hono();
    app.route("/health", health);

    // Request without any Authorization header should succeed
    const res = await app.request("/health");
    expect(res.status).toBe(200);
  });
});
