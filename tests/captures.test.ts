import { describe, test, expect, beforeEach } from "bun:test";
import { Hono } from "hono";
import type { Database } from "bun:sqlite";
import { createDatabase } from "../src/db/schema";
import { captures } from "../src/routes/captures";

/**
 * Full test suite for capture CRUD routes (CAP-11).
 * Tests all happy paths and error cases for the Capture API.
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

    test("returns 400 for invalid tags format - not an array", async () => {
      const res = await app.request("/api/captures", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: "Test", tags: "not-an-array" }),
      });

      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.error).toContain("tags must be an array");
    });

    test("returns 400 for invalid tags format - non-string items", async () => {
      const res = await app.request("/api/captures", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: "Test", tags: [1, 2, 3] }),
      });

      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.error).toContain("tags must be an array of strings");
    });

    test("returns 400 for invalid JSON body", async () => {
      const res = await app.request("/api/captures", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "not valid json",
      });

      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.error).toContain("Invalid JSON");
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

    test("filters by tag correctly", async () => {
      // Create captures with different tags
      await app.request("/api/captures", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: "Work task", tags: ["work", "important"] }),
      });
      await app.request("/api/captures", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: "Personal note", tags: ["personal"] }),
      });
      await app.request("/api/captures", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: "Another work item", tags: ["work"] }),
      });

      // Filter by 'work' tag
      const res = await app.request("/api/captures?tag=work");
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.data.length).toBe(2);
      const contents = body.data.map((c: { content: string }) => c.content);
      expect(contents).toContain("Work task");
      expect(contents).toContain("Another work item");
      expect(contents).not.toContain("Personal note");
    });

    test("filters by tag - returns empty for non-matching tag", async () => {
      await app.request("/api/captures", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: "Some content", tags: ["foo"] }),
      });

      const res = await app.request("/api/captures?tag=nonexistent");
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.data).toEqual([]);
    });

    test("searches content correctly", async () => {
      await app.request("/api/captures", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: "Article about machine learning and AI" }),
      });
      await app.request("/api/captures", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: "Recipe for chocolate cake" }),
      });
      await app.request("/api/captures", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: "Deep learning tutorial" }),
      });

      // Search for 'learning'
      const res = await app.request("/api/captures?search=learning");
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.data.length).toBe(2);
      const contents = body.data.map((c: { content: string }) => c.content);
      expect(contents).toContain("Article about machine learning and AI");
      expect(contents).toContain("Deep learning tutorial");
      expect(contents).not.toContain("Recipe for chocolate cake");
    });

    test("search is case insensitive", async () => {
      await app.request("/api/captures", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: "IMPORTANT MEETING notes" }),
      });

      const res = await app.request("/api/captures?search=important");
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.data.length).toBe(1);
      expect(body.data[0].content).toBe("IMPORTANT MEETING notes");
    });

    test("search returns empty for non-matching term", async () => {
      await app.request("/api/captures", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: "Some content here" }),
      });

      const res = await app.request("/api/captures?search=nonexistent");
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.data).toEqual([]);
    });

    test("returns 400 for invalid limit parameter", async () => {
      const res = await app.request("/api/captures?limit=invalid");
      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.error).toContain("limit");
    });

    test("returns 400 for negative limit parameter", async () => {
      const res = await app.request("/api/captures?limit=-1");
      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.error).toContain("limit");
    });

    test("deleted captures do not appear in list", async () => {
      // Create two captures
      const createRes1 = await app.request("/api/captures", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: "Keep this" }),
      });
      const created1 = await createRes1.json();

      const createRes2 = await app.request("/api/captures", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: "Delete this" }),
      });
      const created2 = await createRes2.json();

      // Delete one capture
      await app.request(`/api/captures/${created2.data.id}`, {
        method: "DELETE",
      });

      // List should only show the non-deleted capture
      const res = await app.request("/api/captures");
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.data.length).toBe(1);
      expect(body.data[0].content).toBe("Keep this");
      expect(body.data[0].id).toBe(created1.data.id);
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
