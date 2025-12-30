import { describe, test, expect, beforeEach } from "bun:test";
import { Database } from "bun:sqlite";
import { initializeSchema, type Capture } from "../src/db/schema";
import { createCapture, listCaptures } from "../src/db/queries";

/**
 * Helper to format a capture for MCP output
 * (duplicated from mcp/server.ts for testing)
 */
function formatCapture(capture: Capture): string {
  const parts = [
    `ID: ${capture.id}`,
    `Content: ${capture.content}`,
  ];

  if (capture.title) {
    parts.push(`Title: ${capture.title}`);
  }

  if (capture.url) {
    parts.push(`URL: ${capture.url}`);
  }

  if (capture.tags) {
    try {
      const tags = JSON.parse(capture.tags);
      if (Array.isArray(tags) && tags.length > 0) {
        parts.push(`Tags: ${tags.join(", ")}`);
      }
    } catch {
      // Skip invalid JSON
    }
  }

  parts.push(`Created: ${capture.created_at}`);

  return parts.join("\n");
}

/**
 * Helper to format multiple captures
 */
function formatCaptures(captures: Capture[]): string {
  if (captures.length === 0) {
    return "No captures found.";
  }

  return captures.map(formatCapture).join("\n\n---\n\n");
}

describe("MCP Server", () => {
  let db: Database;

  beforeEach(() => {
    db = new Database(":memory:");
    initializeSchema(db);
  });

  describe("formatCapture helper", () => {
    test("formats capture with all fields", () => {
      const capture = createCapture(db, {
        content: "Test content",
        title: "Test Title",
        url: "https://example.com",
        tags: ["tag1", "tag2"],
      });

      const formatted = formatCapture(capture);

      expect(formatted).toContain("ID: " + capture.id);
      expect(formatted).toContain("Content: Test content");
      expect(formatted).toContain("Title: Test Title");
      expect(formatted).toContain("URL: https://example.com");
      expect(formatted).toContain("Tags: tag1, tag2");
      expect(formatted).toContain("Created:");
    });

    test("formats capture with only required fields", () => {
      const capture = createCapture(db, {
        content: "Minimal content",
      });

      const formatted = formatCapture(capture);

      expect(formatted).toContain("ID: " + capture.id);
      expect(formatted).toContain("Content: Minimal content");
      expect(formatted).not.toContain("Title:");
      expect(formatted).not.toContain("URL:");
      expect(formatted).not.toContain("Tags:");
      expect(formatted).toContain("Created:");
    });

    test("handles invalid JSON in tags gracefully", () => {
      const capture: Capture = {
        id: "test-id",
        content: "Test",
        title: null,
        url: null,
        tags: "not valid json",
        created_at: new Date().toISOString(),
        deleted_at: null,
      };

      const formatted = formatCapture(capture);

      expect(formatted).toContain("ID: test-id");
      expect(formatted).toContain("Content: Test");
      expect(formatted).not.toContain("Tags:");
    });

    test("handles empty tags array", () => {
      const capture: Capture = {
        id: "test-id",
        content: "Test",
        title: null,
        url: null,
        tags: "[]",
        created_at: new Date().toISOString(),
        deleted_at: null,
      };

      const formatted = formatCapture(capture);
      expect(formatted).not.toContain("Tags:");
    });
  });

  describe("formatCaptures helper", () => {
    test("returns message for empty array", () => {
      const formatted = formatCaptures([]);
      expect(formatted).toBe("No captures found.");
    });

    test("formats single capture", () => {
      const capture = createCapture(db, { content: "Single" });
      const formatted = formatCaptures([capture]);

      expect(formatted).toContain("Content: Single");
      expect(formatted).not.toContain("---");
    });

    test("formats multiple captures with separator", () => {
      const capture1 = createCapture(db, { content: "First" });
      const capture2 = createCapture(db, { content: "Second" });

      const formatted = formatCaptures([capture1, capture2]);

      expect(formatted).toContain("Content: First");
      expect(formatted).toContain("Content: Second");
      expect(formatted).toContain("---");
    });
  });

  describe("list_captures tool logic", () => {
    test("returns captures with default limit", () => {
      // Create more than default limit
      for (let i = 0; i < 15; i++) {
        createCapture(db, { content: `Capture ${i}` });
      }

      const captures = listCaptures(db, { limit: 10 });
      expect(captures.length).toBe(10);
    });

    test("returns captures filtered by tag", () => {
      createCapture(db, { content: "Tagged", tags: ["important"] });
      createCapture(db, { content: "Not tagged" });

      const captures = listCaptures(db, { tag: "important" });
      expect(captures.length).toBe(1);
      expect(captures[0].content).toBe("Tagged");
    });

    test("returns all captures when no filter", () => {
      createCapture(db, { content: "One" });
      createCapture(db, { content: "Two" });

      const captures = listCaptures(db);
      expect(captures.length).toBe(2);
    });
  });

  describe("search_captures tool logic", () => {
    test("finds captures by keyword in content", () => {
      createCapture(db, { content: "Article about TypeScript" });
      createCapture(db, { content: "Python tutorial" });

      const captures = listCaptures(db, { search: "TypeScript" });
      expect(captures.length).toBe(1);
      expect(captures[0].content).toContain("TypeScript");
    });

    test("returns empty when no matches", () => {
      createCapture(db, { content: "Some content" });

      const captures = listCaptures(db, { search: "nonexistent" });
      expect(captures.length).toBe(0);
    });

    test("search is case-insensitive via LIKE", () => {
      createCapture(db, { content: "UPPERCASE content" });

      // Note: SQLite LIKE is case-insensitive for ASCII by default
      const captures = listCaptures(db, { search: "uppercase" });
      expect(captures.length).toBe(1);
    });
  });

  describe("create_capture tool logic", () => {
    test("creates capture with all fields", () => {
      const capture = createCapture(db, {
        content: "New capture",
        title: "My Title",
        url: "https://example.com",
        tags: ["test"],
      });

      expect(capture.id).toBeDefined();
      expect(capture.content).toBe("New capture");
      expect(capture.title).toBe("My Title");
      expect(capture.url).toBe("https://example.com");
      expect(capture.tags).toBe('["test"]');
      expect(capture.created_at).toBeDefined();
    });

    test("creates capture with only content", () => {
      const capture = createCapture(db, {
        content: "Minimal",
      });

      expect(capture.id).toBeDefined();
      expect(capture.content).toBe("Minimal");
      expect(capture.title).toBeNull();
      expect(capture.url).toBeNull();
      expect(capture.tags).toBeNull();
    });

    test("persists capture to database", () => {
      const created = createCapture(db, { content: "Persisted" });
      const captures = listCaptures(db);

      expect(captures.length).toBe(1);
      expect(captures[0].id).toBe(created.id);
    });
  });
});
