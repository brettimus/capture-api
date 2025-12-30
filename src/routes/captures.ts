import { Hono } from "hono";
import type { Database } from "bun:sqlite";
import {
  createCapture,
  listCaptures,
  getCapture,
  deleteCapture,
  type CreateCaptureInput,
} from "../db/queries";

/**
 * Capture CRUD routes - provides REST API for capture operations.
 * All routes require authentication via the auth middleware.
 */

/**
 * Type for the Hono app with database context
 */
type CapturesEnv = {
  Variables: {
    db: Database;
  };
};

const captures = new Hono<CapturesEnv>();

/**
 * Validate create capture input.
 * @param body - Request body
 * @returns Validated input or error message
 */
function validateCreateInput(
  body: unknown
): { valid: true; data: CreateCaptureInput } | { valid: false; error: string } {
  if (typeof body !== "object" || body === null) {
    return { valid: false, error: "Request body must be a JSON object" };
  }

  const input = body as Record<string, unknown>;

  // content is required
  if (typeof input.content !== "string") {
    return { valid: false, error: "content is required and must be a string" };
  }

  if (input.content.trim().length === 0) {
    return { valid: false, error: "content cannot be empty" };
  }

  // title is optional but must be string if provided
  if (input.title !== undefined && input.title !== null && typeof input.title !== "string") {
    return { valid: false, error: "title must be a string" };
  }

  // url is optional but must be string if provided
  if (input.url !== undefined && input.url !== null && typeof input.url !== "string") {
    return { valid: false, error: "url must be a string" };
  }

  // tags is optional but must be array of strings if provided
  if (input.tags !== undefined && input.tags !== null) {
    if (!Array.isArray(input.tags)) {
      return { valid: false, error: "tags must be an array" };
    }
    for (const tag of input.tags) {
      if (typeof tag !== "string") {
        return { valid: false, error: "tags must be an array of strings" };
      }
    }
  }

  return {
    valid: true,
    data: {
      content: input.content,
      title: input.title as string | undefined,
      url: input.url as string | undefined,
      tags: input.tags as string[] | undefined,
    },
  };
}

/**
 * Parse capture for JSON response.
 * Converts tags from JSON string to array.
 */
function formatCaptureForResponse(capture: {
  id: string;
  content: string;
  title: string | null;
  url: string | null;
  tags: string | null;
  created_at: string;
  deleted_at: string | null;
}) {
  return {
    id: capture.id,
    content: capture.content,
    title: capture.title,
    url: capture.url,
    tags: capture.tags ? JSON.parse(capture.tags) : null,
    created_at: capture.created_at,
  };
}

/**
 * POST /api/captures - Create a new capture
 * Body: { content: string, title?: string, url?: string, tags?: string[] }
 * Returns: { data: capture } with 201 Created
 */
captures.post("/", async (c) => {
  const db = c.get("db");

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "Invalid JSON body" }, 400);
  }

  const validation = validateCreateInput(body);
  if (!validation.valid) {
    return c.json({ error: validation.error }, 400);
  }

  const capture = createCapture(db, validation.data);
  return c.json({ data: formatCaptureForResponse(capture) }, 201);
});

/**
 * GET /api/captures - List captures with optional filtering
 * Query params: ?limit=N, ?tag=name, ?search=term
 * Returns: { data: capture[] }
 */
captures.get("/", (c) => {
  const db = c.get("db");

  const limitParam = c.req.query("limit");
  const tag = c.req.query("tag");
  const search = c.req.query("search");

  // Validate limit parameter
  let limit: number | undefined;
  if (limitParam) {
    limit = parseInt(limitParam, 10);
    if (isNaN(limit) || limit < 1) {
      return c.json({ error: "limit must be a positive integer" }, 400);
    }
  }

  const captureList = listCaptures(db, { limit, tag, search });
  const formattedCaptures = captureList.map(formatCaptureForResponse);

  return c.json({ data: formattedCaptures });
});

/**
 * GET /api/captures/:id - Get a single capture by ID
 * Returns: { data: capture } or { error: "Not found" } with 404
 */
captures.get("/:id", (c) => {
  const db = c.get("db");
  const id = c.req.param("id");

  const capture = getCapture(db, id);

  if (!capture) {
    return c.json({ error: "Not found" }, 404);
  }

  return c.json({ data: formatCaptureForResponse(capture) });
});

/**
 * DELETE /api/captures/:id - Soft delete a capture
 * Returns: { data: { deleted: true } } or { error: "Not found" } with 404
 */
captures.delete("/:id", (c) => {
  const db = c.get("db");
  const id = c.req.param("id");

  const deleted = deleteCapture(db, id);

  if (!deleted) {
    return c.json({ error: "Not found" }, 404);
  }

  return c.json({ data: { deleted: true } });
});

export { captures };
