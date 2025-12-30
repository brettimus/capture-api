import { Hono } from "hono";

/**
 * Health check router - provides basic health status endpoint.
 * No authentication required for this endpoint.
 */
const health = new Hono();

/**
 * GET /health - Health check endpoint
 * Returns the server status and current timestamp.
 * This endpoint does not require authentication.
 */
health.get("/", (c) => {
  return c.json({
    status: "ok",
    timestamp: new Date().toISOString(),
  });
});

export { health };
