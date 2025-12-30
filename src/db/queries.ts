import { Database } from "bun:sqlite";
import type { Capture } from "./schema";

/**
 * Input type for creating a new capture
 */
export interface CreateCaptureInput {
  content: string;
  title?: string | null;
  url?: string | null;
  tags?: string[] | null;
}

/**
 * Options for listing captures
 */
export interface ListCapturesOptions {
  limit?: number;
  tag?: string;
  search?: string;
}

/**
 * Statistics about captures
 */
export interface CaptureStats {
  total: number;
  thisWeek: number;
  topTags: Array<{ tag: string; count: number }>;
}

/**
 * Create a new capture in the database.
 *
 * @param db - Database connection
 * @param input - Capture data
 * @returns The created capture
 */
export function createCapture(db: Database, input: CreateCaptureInput): Capture {
  const id = crypto.randomUUID();
  const created_at = new Date().toISOString();
  const tags = input.tags ? JSON.stringify(input.tags) : null;

  const stmt = db.prepare(`
    INSERT INTO captures (id, content, title, url, tags, created_at, deleted_at)
    VALUES (?, ?, ?, ?, ?, ?, NULL)
  `);

  stmt.run(id, input.content, input.title ?? null, input.url ?? null, tags, created_at);

  return {
    id,
    content: input.content,
    title: input.title ?? null,
    url: input.url ?? null,
    tags,
    created_at,
    deleted_at: null,
  };
}

/**
 * List captures with optional filtering.
 * Returns newest first, excludes soft-deleted captures.
 *
 * @param db - Database connection
 * @param options - Filtering options
 * @returns Array of captures
 */
export function listCaptures(db: Database, options: ListCapturesOptions = {}): Capture[] {
  const { limit, tag, search } = options;
  const params: (string | number)[] = [];
  const conditions: string[] = ["deleted_at IS NULL"];

  // Filter by tag (search within JSON array)
  if (tag) {
    conditions.push("tags LIKE ?");
    params.push(`%"${tag}"%`);
  }

  // Full-text search on content
  if (search) {
    conditions.push("content LIKE ?");
    params.push(`%${search}%`);
  }

  let sql = `
    SELECT id, content, title, url, tags, created_at, deleted_at
    FROM captures
    WHERE ${conditions.join(" AND ")}
    ORDER BY created_at DESC
  `;

  if (limit && limit > 0) {
    sql += " LIMIT ?";
    params.push(limit);
  }

  const stmt = db.prepare(sql);
  return stmt.all(...params) as Capture[];
}

/**
 * Get a single capture by ID.
 * Returns null if not found or soft-deleted.
 *
 * @param db - Database connection
 * @param id - Capture ID
 * @returns The capture or null
 */
export function getCapture(db: Database, id: string): Capture | null {
  const stmt = db.prepare(`
    SELECT id, content, title, url, tags, created_at, deleted_at
    FROM captures
    WHERE id = ? AND deleted_at IS NULL
  `);

  const result = stmt.get(id) as Capture | null;
  return result ?? null;
}

/**
 * Soft delete a capture by setting deleted_at timestamp.
 *
 * @param db - Database connection
 * @param id - Capture ID
 * @returns true if capture was found and deleted, false if not found
 */
export function deleteCapture(db: Database, id: string): boolean {
  const deleted_at = new Date().toISOString();

  const stmt = db.prepare(`
    UPDATE captures
    SET deleted_at = ?
    WHERE id = ? AND deleted_at IS NULL
  `);

  const result = stmt.run(deleted_at, id);
  return result.changes > 0;
}

/**
 * Get statistics about captures.
 *
 * @param db - Database connection
 * @returns Statistics including total count, this week count, and top tags
 */
export function getStats(db: Database): CaptureStats {
  // Total count (excluding soft-deleted)
  const totalStmt = db.prepare(`
    SELECT COUNT(*) as count FROM captures WHERE deleted_at IS NULL
  `);
  const totalResult = totalStmt.get() as { count: number };
  const total = totalResult.count;

  // This week count (last 7 days)
  const oneWeekAgo = new Date();
  oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
  const weekStmt = db.prepare(`
    SELECT COUNT(*) as count FROM captures
    WHERE deleted_at IS NULL AND created_at >= ?
  `);
  const weekResult = weekStmt.get(oneWeekAgo.toISOString()) as { count: number };
  const thisWeek = weekResult.count;

  // Top tags - extract from JSON arrays and count
  const tagsStmt = db.prepare(`
    SELECT tags FROM captures WHERE deleted_at IS NULL AND tags IS NOT NULL
  `);
  const tagsResults = tagsStmt.all() as Array<{ tags: string }>;

  // Count tag occurrences
  const tagCounts: Record<string, number> = {};
  for (const row of tagsResults) {
    try {
      const parsedTags = JSON.parse(row.tags) as string[];
      for (const tag of parsedTags) {
        tagCounts[tag] = (tagCounts[tag] || 0) + 1;
      }
    } catch {
      // Skip invalid JSON
    }
  }

  // Sort by count and take top 10
  const topTags = Object.entries(tagCounts)
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  return {
    total,
    thisWeek,
    topTags,
  };
}
