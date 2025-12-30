import { describe, test, expect, beforeEach } from "bun:test";
import { Hono } from "hono";
import type { Database } from "bun:sqlite";
import { createDatabase } from "../src/db/schema";
import { createCapture } from "../src/db/queries";
import { stats } from "../src/routes/stats";

/**
 * Tests for the stats endpoint.
 */

type Env = {
  Variables: {
    db: Database;
  };
};

describe("stats routes", () => {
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

    app.route("/api/stats", stats);
  });

  describe("GET /api/stats", () => {
    test("returns zero counts for empty database", async () => {
      const res = await app.request("/api/stats");
      expect(res.status).toBe(200);

      const body = await res.json();
      expect(body.data).toBeDefined();
      expect(body.data.total).toBe(0);
      expect(body.data.thisWeek).toBe(0);
      expect(body.data.topTags).toEqual([]);
    });

    test("returns correct total count", async () => {
      // Create 3 captures
      createCapture(db, { content: "Capture 1" });
      createCapture(db, { content: "Capture 2" });
      createCapture(db, { content: "Capture 3" });

      const res = await app.request("/api/stats");
      expect(res.status).toBe(200);

      const body = await res.json();
      expect(body.data.total).toBe(3);
    });

    test("returns correct this week count", async () => {
      // Create captures (all should be this week since they're just created)
      createCapture(db, { content: "Capture 1" });
      createCapture(db, { content: "Capture 2" });

      const res = await app.request("/api/stats");
      expect(res.status).toBe(200);

      const body = await res.json();
      expect(body.data.thisWeek).toBe(2);
    });

    test("returns correct top tags", async () => {
      // Create captures with various tags
      createCapture(db, { content: "Capture 1", tags: ["reading", "ai"] });
      createCapture(db, { content: "Capture 2", tags: ["reading", "tech"] });
      createCapture(db, { content: "Capture 3", tags: ["reading"] });
      createCapture(db, { content: "Capture 4", tags: ["ideas"] });

      const res = await app.request("/api/stats");
      expect(res.status).toBe(200);

      const body = await res.json();
      expect(body.data.topTags.length).toBeGreaterThan(0);

      // "reading" should be the top tag with 3 occurrences
      expect(body.data.topTags[0].tag).toBe("reading");
      expect(body.data.topTags[0].count).toBe(3);
    });

    test("returns tags sorted by count descending", async () => {
      createCapture(db, { content: "Capture 1", tags: ["a", "b", "c"] });
      createCapture(db, { content: "Capture 2", tags: ["b", "c"] });
      createCapture(db, { content: "Capture 3", tags: ["c"] });

      const res = await app.request("/api/stats");
      expect(res.status).toBe(200);

      const body = await res.json();
      const tags = body.data.topTags;

      // c: 3, b: 2, a: 1
      expect(tags[0].tag).toBe("c");
      expect(tags[0].count).toBe(3);
      expect(tags[1].tag).toBe("b");
      expect(tags[1].count).toBe(2);
      expect(tags[2].tag).toBe("a");
      expect(tags[2].count).toBe(1);
    });

    test("excludes soft-deleted captures from counts", async () => {
      createCapture(db, { content: "Active" });

      // Manually soft-delete a capture
      const deletedCapture = createCapture(db, { content: "Deleted", tags: ["should-not-count"] });
      db.prepare("UPDATE captures SET deleted_at = ? WHERE id = ?").run(
        new Date().toISOString(),
        deletedCapture.id
      );

      const res = await app.request("/api/stats");
      expect(res.status).toBe(200);

      const body = await res.json();
      expect(body.data.total).toBe(1);
      expect(body.data.thisWeek).toBe(1);

      // Deleted capture's tags should not appear
      const tagNames = body.data.topTags.map((t: { tag: string }) => t.tag);
      expect(tagNames).not.toContain("should-not-count");
    });

    test("handles captures without tags", async () => {
      createCapture(db, { content: "No tags capture" });
      createCapture(db, { content: "With tags", tags: ["test"] });

      const res = await app.request("/api/stats");
      expect(res.status).toBe(200);

      const body = await res.json();
      expect(body.data.total).toBe(2);
      expect(body.data.topTags.length).toBe(1);
      expect(body.data.topTags[0].tag).toBe("test");
    });
  });
});
