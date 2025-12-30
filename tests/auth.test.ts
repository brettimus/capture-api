import { describe, test, expect, beforeEach, afterEach } from "bun:test";
import { Hono } from "hono";
import { authMiddleware, getApiKey, isAuthenticated } from "../src/middleware/auth";

/**
 * Tests for API key authentication middleware
 */

describe("auth middleware", () => {
  let originalApiKey: string | undefined;

  beforeEach(() => {
    // Save original env value
    originalApiKey = process.env.CAPTURE_API_KEY;
  });

  afterEach(() => {
    // Restore original env value
    if (originalApiKey !== undefined) {
      process.env.CAPTURE_API_KEY = originalApiKey;
    } else {
      delete process.env.CAPTURE_API_KEY;
    }
  });

  describe("getApiKey", () => {
    test("returns the API key from environment", () => {
      process.env.CAPTURE_API_KEY = "test-api-key";
      expect(getApiKey()).toBe("test-api-key");
    });

    test("returns undefined when API key not set", () => {
      delete process.env.CAPTURE_API_KEY;
      expect(getApiKey()).toBeUndefined();
    });
  });

  describe("authMiddleware", () => {
    test("returns 401 for missing Authorization header", async () => {
      process.env.CAPTURE_API_KEY = "test-key";
      const app = new Hono();
      app.use("/*", authMiddleware());
      app.get("/test", (c) => c.json({ data: "success" }));

      const res = await app.request("/test");
      expect(res.status).toBe(401);
      const body = await res.json();
      expect(body.error).toBe("Missing or invalid Authorization header");
    });

    test("returns 401 for invalid Bearer token format - no space", async () => {
      process.env.CAPTURE_API_KEY = "test-key";
      const app = new Hono();
      app.use("/*", authMiddleware());
      app.get("/test", (c) => c.json({ data: "success" }));

      const res = await app.request("/test", {
        headers: { Authorization: "Bearertoken" },
      });
      expect(res.status).toBe(401);
      const body = await res.json();
      expect(body.error).toBe("Missing or invalid Authorization header");
    });

    test("returns 401 for wrong auth type", async () => {
      process.env.CAPTURE_API_KEY = "test-key";
      const app = new Hono();
      app.use("/*", authMiddleware());
      app.get("/test", (c) => c.json({ data: "success" }));

      const res = await app.request("/test", {
        headers: { Authorization: "Basic dXNlcjpwYXNz" },
      });
      expect(res.status).toBe(401);
      const body = await res.json();
      expect(body.error).toBe("Missing or invalid Authorization header");
    });

    test("returns 401 for invalid API key", async () => {
      process.env.CAPTURE_API_KEY = "correct-key";
      const app = new Hono();
      app.use("/*", authMiddleware());
      app.get("/test", (c) => c.json({ data: "success" }));

      const res = await app.request("/test", {
        headers: { Authorization: "Bearer wrong-key" },
      });
      expect(res.status).toBe(401);
      const body = await res.json();
      expect(body.error).toBe("Invalid API key");
    });

    test("returns 401 for empty token", async () => {
      process.env.CAPTURE_API_KEY = "test-key";
      const app = new Hono();
      app.use("/*", authMiddleware());
      app.get("/test", (c) => c.json({ data: "success" }));

      const res = await app.request("/test", {
        headers: { Authorization: "Bearer " },
      });
      expect(res.status).toBe(401);
      const body = await res.json();
      expect(body.error).toBe("Missing or invalid Authorization header");
    });

    test("returns 500 when API key not configured", async () => {
      delete process.env.CAPTURE_API_KEY;
      const app = new Hono();
      app.use("/*", authMiddleware());
      app.get("/test", (c) => c.json({ data: "success" }));

      const res = await app.request("/test", {
        headers: { Authorization: "Bearer some-key" },
      });
      expect(res.status).toBe(500);
      const body = await res.json();
      expect(body.error).toBe("Server configuration error: API key not configured");
    });

    test("passes through with valid API key", async () => {
      process.env.CAPTURE_API_KEY = "valid-key";
      const app = new Hono();
      app.use("/*", authMiddleware());
      app.get("/test", (c) => c.json({ data: "success" }));

      const res = await app.request("/test", {
        headers: { Authorization: "Bearer valid-key" },
      });
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.data).toBe("success");
    });

    test("accepts lowercase bearer prefix", async () => {
      process.env.CAPTURE_API_KEY = "valid-key";
      const app = new Hono();
      app.use("/*", authMiddleware());
      app.get("/test", (c) => c.json({ data: "success" }));

      const res = await app.request("/test", {
        headers: { Authorization: "bearer valid-key" },
      });
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.data).toBe("success");
    });

    test("can be applied to specific routes only", async () => {
      process.env.CAPTURE_API_KEY = "valid-key";
      const app = new Hono();
      app.use("/api/*", authMiddleware());
      app.get("/health", (c) => c.json({ status: "ok" }));
      app.get("/api/data", (c) => c.json({ data: "protected" }));

      // Health endpoint - no auth needed
      const healthRes = await app.request("/health");
      expect(healthRes.status).toBe(200);
      const healthBody = await healthRes.json();
      expect(healthBody.status).toBe("ok");

      // API endpoint - auth required
      const apiResNoAuth = await app.request("/api/data");
      expect(apiResNoAuth.status).toBe(401);

      // API endpoint - with auth
      const apiResWithAuth = await app.request("/api/data", {
        headers: { Authorization: "Bearer valid-key" },
      });
      expect(apiResWithAuth.status).toBe(200);
      const apiBody = await apiResWithAuth.json();
      expect(apiBody.data).toBe("protected");
    });
  });

  describe("isAuthenticated helper", () => {
    test("returns true for valid auth", async () => {
      process.env.CAPTURE_API_KEY = "valid-key";
      const app = new Hono();
      app.get("/test", (c) => {
        return c.json({ authenticated: isAuthenticated(c) });
      });

      const res = await app.request("/test", {
        headers: { Authorization: "Bearer valid-key" },
      });
      const body = await res.json();
      expect(body.authenticated).toBe(true);
    });

    test("returns false for invalid auth", async () => {
      process.env.CAPTURE_API_KEY = "valid-key";
      const app = new Hono();
      app.get("/test", (c) => {
        return c.json({ authenticated: isAuthenticated(c) });
      });

      const res = await app.request("/test", {
        headers: { Authorization: "Bearer wrong-key" },
      });
      const body = await res.json();
      expect(body.authenticated).toBe(false);
    });

    test("returns false when no auth header", async () => {
      process.env.CAPTURE_API_KEY = "valid-key";
      const app = new Hono();
      app.get("/test", (c) => {
        return c.json({ authenticated: isAuthenticated(c) });
      });

      const res = await app.request("/test");
      const body = await res.json();
      expect(body.authenticated).toBe(false);
    });

    test("returns false when API key not configured", async () => {
      delete process.env.CAPTURE_API_KEY;
      const app = new Hono();
      app.get("/test", (c) => {
        return c.json({ authenticated: isAuthenticated(c) });
      });

      const res = await app.request("/test", {
        headers: { Authorization: "Bearer any-key" },
      });
      const body = await res.json();
      expect(body.authenticated).toBe(false);
    });
  });
});
