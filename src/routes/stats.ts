import { Hono } from "hono";
import type { Database } from "bun:sqlite";
import { getStats } from "../db/queries";

/**
 * Stats router - provides capture statistics endpoint.
 * Requires authentication via the auth middleware.
 */

/**
 * Type for the Hono app with database context
 */
type StatsEnv = {
  Variables: {
    db: Database;
  };
};

const stats = new Hono<StatsEnv>();

/**
 * GET /api/stats - Get capture statistics
 * Returns total count, this week count, and top tags.
 *
 * Response: {
 *   data: {
 *     total: number,
 *     thisWeek: number,
 *     topTags: Array<{ tag: string, count: number }>
 *   }
 * }
 */
stats.get("/", (c) => {
  const db = c.get("db");
  const captureStats = getStats(db);

  return c.json({
    data: captureStats,
  });
});

export { stats };
