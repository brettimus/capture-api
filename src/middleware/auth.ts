import type { Context, Next, MiddlewareHandler } from "hono";

/**
 * API key authentication middleware for Hono.
 * Validates Bearer tokens against CAPTURE_API_KEY environment variable.
 */

/**
 * Get the API key from environment variables.
 * @returns The API key or undefined if not set
 */
export function getApiKey(): string | undefined {
  return process.env.CAPTURE_API_KEY;
}

/**
 * Extract Bearer token from Authorization header.
 * @param authHeader - The Authorization header value
 * @returns The token or null if invalid format
 */
function extractBearerToken(authHeader: string | null | undefined): string | null {
  if (!authHeader) return null;

  const parts = authHeader.split(" ");
  if (parts.length !== 2) return null;
  if (parts[0].toLowerCase() !== "bearer") return null;

  return parts[1];
}

/**
 * Authentication middleware that validates Bearer tokens.
 *
 * Usage:
 *   app.use("/api/*", authMiddleware);
 *
 * @returns Hono middleware handler
 */
export function authMiddleware(): MiddlewareHandler {
  return async (c: Context, next: Next) => {
    const apiKey = getApiKey();

    // If no API key is configured, deny all requests
    if (!apiKey) {
      return c.json({ error: "Server configuration error: API key not configured" }, 500);
    }

    const authHeader = c.req.header("Authorization");
    const token = extractBearerToken(authHeader);

    // Check for missing authorization header
    if (!token) {
      return c.json({ error: "Missing or invalid Authorization header" }, 401);
    }

    // Validate the token against the configured API key
    if (token !== apiKey) {
      return c.json({ error: "Invalid API key" }, 401);
    }

    // Token is valid, continue to the route handler
    await next();
  };
}

/**
 * Helper to check if a request is authenticated (for conditional logic).
 * @param c - Hono context
 * @returns true if the request has a valid API key
 */
export function isAuthenticated(c: Context): boolean {
  const apiKey = getApiKey();
  if (!apiKey) return false;

  const authHeader = c.req.header("Authorization");
  const token = extractBearerToken(authHeader);

  return token === apiKey;
}
