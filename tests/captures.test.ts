import { describe, test, expect, beforeEach } from "bun:test";
import { Hono } from "hono";
import type { Database } from "bun:sqlite";
import { createDatabase } from "../src/db/schema";
import { captures } from "../src/routes/captures";

/**
 * Quick integration tests for capture CRUD routes.
 * Full test suite is CAP-11.
 */

type Env = {
  Variables: {
    db: Database;
  };
};

describe("captures routes", () => {
  let app: Hono<Env>;
  let db: Database;

  beforeEach(() => {
    db = createDatabase(":memory:");
    app = new Hono<Env>();

    // Add middleware to inject database
    app.use("*", async (c, next) => {
      c.set("db", db);
      await next();
    });

    app.route("/api/captures", captures);
  });

  describe("POST /api/captures", () => {
    test("creates a capture with required content", async () => {
      const res = await app.request("/api/captures", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: "Test capture" }),
      });

      expect(res.status).toBe(201);
      const body = await res.json();
      expect(body.data).toBeDefined();
      expect(body.data.content).toBe("Test capture");
      expect(body.data.id).toBeDefined();
    });

    test("creates a capture with all fields", async () => {
      const res = await app.request("/api/captures", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: "Full capture",
          title: "Test Title",
          url: "https://example.com",
          tags: ["test", "example"],
        }),
      });

      expect(res.status).toBe(201);
      const body = await res.json();
      expect(body.data.content).toBe("Full capture");
      expect(body.data.title).toBe("Test Title");
      expect(body.data.url).toBe("https://example.com");
      expect(body.data.tags).toEqual(["test", "example"]);
    });

    test("returns 400 for missing content", async () => {
      const res = await app.request("/api/captures", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "No content" }),
      });

      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.error).toContain("content");
    });

    test("returns 400 for empty content", async () => {
      const res = await app.request("/api/captures", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: "   " }),
      });

      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.error).toContain("empty");
    });
  });

  describe("GET /api/captures", () => {
    test("returns empty array when no captures exist", async () => {
      const res = await app.request("/api/captures");
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.data).toEqual([]);
    });

    test("returns all captures", async () => {
      // Create two captures
      await app.request("/api/captures", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: "First" }),
      });
      await app.request("/api/captures", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: "Second" }),
      });

      const res = await app.request("/api/captures");
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.data.length).toBe(2);
      // Order depends on timestamp granularity, just verify both exist
      const contents = body.data.map((c: { content: string }) => c.content);
      expect(contents).toContain("First");
      expect(contents).toContain("Second");
    });

    test("respects limit parameter", async () => {
      await app.request("/api/captures", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: "First" }),
      });
      await app.request("/api/captures", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: "Second" }),
      });

      const res = await app.request("/api/captures?limit=1");
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.data.length).toBe(1);
    });
  });

  describe("GET /api/captures/:id", () => {
    test("returns capture by ID", async () => {
      const createRes = await app.request("/api/captures", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: "Test" }),
      });
      const created = await createRes.json();

      const res = await app.request(`/api/captures/${created.data.id}`);
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.data.content).toBe("Test");
    });

    test("returns 404 for non-existent ID", async () => {
      const res = await app.request("/api/captures/non-existent-id");
      expect(res.status).toBe(404);
      const body = await res.json();
      expect(body.error).toBe("Not found");
    });
  });

  describe("DELETE /api/captures/:id", () => {
    test("soft deletes capture", async () => {
      const createRes = await app.request("/api/captures", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: "To delete" }),
      });
      const created = await createRes.json();

      const deleteRes = await app.request(`/api/captures/${created.data.id}`, {
        method: "DELETE",
      });
      expect(deleteRes.status).toBe(200);
      const deleteBody = await deleteRes.json();
      expect(deleteBody.data.deleted).toBe(true);

      // Verify capture is no longer accessible
      const getRes = await app.request(`/api/captures/${created.data.id}`);
      expect(getRes.status).toBe(404);
    });

    test("returns 404 for non-existent ID", async () => {
      const res = await app.request("/api/captures/non-existent-id", {
        method: "DELETE",
      });
      expect(res.status).toBe(404);
      const body = await res.json();
      expect(body.error).toBe("Not found");
    });
  });
});
