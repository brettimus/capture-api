import { describe, test, expect, beforeEach } from "bun:test";
import { Database } from "bun:sqlite";
import { initializeSchema } from "../src/db/schema";
import {
  createCapture,
  listCaptures,
  getCapture,
  deleteCapture,
  getStats,
} from "../src/db/queries";

describe("Database query functions", () => {
  let db: Database;

  beforeEach(() => {
    // Create fresh in-memory database for each test
    db = new Database(":memory:");
    initializeSchema(db);
  });

  describe("createCapture", () => {
    test("creates a capture with required fields", () => {
      const capture = createCapture(db, { content: "Test content" });

      expect(capture.id).toBeDefined();
      expect(capture.content).toBe("Test content");
      expect(capture.title).toBeNull();
      expect(capture.url).toBeNull();
      expect(capture.tags).toBeNull();
      expect(capture.created_at).toBeDefined();
      expect(capture.deleted_at).toBeNull();
    });

    test("creates a capture with all fields", () => {
      const capture = createCapture(db, {
        content: "Full capture",
        title: "My Title",
        url: "https://example.com",
        tags: ["tag1", "tag2"],
      });

      expect(capture.content).toBe("Full capture");
      expect(capture.title).toBe("My Title");
      expect(capture.url).toBe("https://example.com");
      expect(capture.tags).toBe('["tag1","tag2"]');
    });

    test("generates unique UUIDs", () => {
      const capture1 = createCapture(db, { content: "One" });
      const capture2 = createCapture(db, { content: "Two" });

      expect(capture1.id).not.toBe(capture2.id);
    });
  });

  describe("listCaptures", () => {
    test("returns empty array when no captures exist", () => {
      const captures = listCaptures(db);
      expect(captures).toEqual([]);
    });

    test("returns captures and sorts by created_at DESC", () => {
      createCapture(db, { content: "First" });
      createCapture(db, { content: "Second" });
      createCapture(db, { content: "Third" });

      const captures = listCaptures(db);
      expect(captures.length).toBe(3);

      // Verify all captures are returned
      const contents = captures.map(c => c.content);
      expect(contents).toContain("First");
      expect(contents).toContain("Second");
      expect(contents).toContain("Third");

      // Verify order is by created_at DESC (newest first)
      for (let i = 0; i < captures.length - 1; i++) {
        expect(captures[i].created_at >= captures[i + 1].created_at).toBe(true);
      }
    });

    test("respects limit option", () => {
      createCapture(db, { content: "One" });
      createCapture(db, { content: "Two" });
      createCapture(db, { content: "Three" });

      const captures = listCaptures(db, { limit: 2 });
      expect(captures.length).toBe(2);
    });

    test("filters by tag", () => {
      createCapture(db, { content: "Tagged", tags: ["important"] });
      createCapture(db, { content: "Untagged" });

      const captures = listCaptures(db, { tag: "important" });
      expect(captures.length).toBe(1);
      expect(captures[0].content).toBe("Tagged");
    });

    test("searches content", () => {
      createCapture(db, { content: "Find me please" });
      createCapture(db, { content: "Something else" });

      const captures = listCaptures(db, { search: "Find" });
      expect(captures.length).toBe(1);
      expect(captures[0].content).toBe("Find me please");
    });

    test("excludes soft-deleted captures", () => {
      const capture = createCapture(db, { content: "To delete" });
      createCapture(db, { content: "To keep" });
      deleteCapture(db, capture.id);

      const captures = listCaptures(db);
      expect(captures.length).toBe(1);
      expect(captures[0].content).toBe("To keep");
    });
  });

  describe("getCapture", () => {
    test("returns capture by ID", () => {
      const created = createCapture(db, { content: "Test" });
      const retrieved = getCapture(db, created.id);

      expect(retrieved).not.toBeNull();
      expect(retrieved!.id).toBe(created.id);
      expect(retrieved!.content).toBe("Test");
    });

    test("returns null for non-existent ID", () => {
      const retrieved = getCapture(db, "non-existent-id");
      expect(retrieved).toBeNull();
    });

    test("returns null for soft-deleted capture", () => {
      const capture = createCapture(db, { content: "Deleted" });
      deleteCapture(db, capture.id);

      const retrieved = getCapture(db, capture.id);
      expect(retrieved).toBeNull();
    });
  });

  describe("deleteCapture", () => {
    test("soft deletes a capture", () => {
      const capture = createCapture(db, { content: "To delete" });
      const result = deleteCapture(db, capture.id);

      expect(result).toBe(true);
      expect(getCapture(db, capture.id)).toBeNull();
    });

    test("returns false for non-existent ID", () => {
      const result = deleteCapture(db, "non-existent-id");
      expect(result).toBe(false);
    });

    test("returns false if already deleted", () => {
      const capture = createCapture(db, { content: "Deleted" });
      deleteCapture(db, capture.id);

      const secondDelete = deleteCapture(db, capture.id);
      expect(secondDelete).toBe(false);
    });
  });

  describe("getStats", () => {
    test("returns zeros for empty database", () => {
      const stats = getStats(db);

      expect(stats.total).toBe(0);
      expect(stats.thisWeek).toBe(0);
      expect(stats.topTags).toEqual([]);
    });

    test("counts total captures", () => {
      createCapture(db, { content: "One" });
      createCapture(db, { content: "Two" });

      const stats = getStats(db);
      expect(stats.total).toBe(2);
    });

    test("counts captures this week", () => {
      createCapture(db, { content: "Recent" });

      const stats = getStats(db);
      expect(stats.thisWeek).toBe(1);
    });

    test("counts top tags", () => {
      createCapture(db, { content: "One", tags: ["common", "rare"] });
      createCapture(db, { content: "Two", tags: ["common"] });
      createCapture(db, { content: "Three", tags: ["common"] });

      const stats = getStats(db);
      expect(stats.topTags[0].tag).toBe("common");
      expect(stats.topTags[0].count).toBe(3);
      expect(stats.topTags[1].tag).toBe("rare");
      expect(stats.topTags[1].count).toBe(1);
    });

    test("excludes soft-deleted from stats", () => {
      const capture = createCapture(db, { content: "Deleted", tags: ["tag"] });
      deleteCapture(db, capture.id);

      const stats = getStats(db);
      expect(stats.total).toBe(0);
      expect(stats.topTags).toEqual([]);
    });
  });
});
