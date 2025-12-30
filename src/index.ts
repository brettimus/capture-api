import { Hono } from "hono";
import { createDatabase, getDatabasePath } from "./db/schema";
import { authMiddleware } from "./middleware/auth";
import { health } from "./routes/health";
import { captures } from "./routes/captures";
import { stats } from "./routes/stats";
import type { Database } from "bun:sqlite";

/**
 * Main entry point for the Capture API.
 * Initializes database, sets up routes, and starts the server.
 */

// Environment configuration
const PORT = parseInt(process.env.PORT || "3000", 10);
const DB_PATH = getDatabasePath();

// Check API key is configured
const apiKey = process.env.CAPTURE_API_KEY;
if (!apiKey) {
  console.error("Error: CAPTURE_API_KEY environment variable is not set.");
  console.error("Please set CAPTURE_API_KEY in your environment or .env file.");
  process.exit(1);
}

// Initialize database
console.log(`Initializing database at: ${DB_PATH}`);
const db = createDatabase(DB_PATH);

/**
 * Type for the Hono app with database context
 */
type AppEnv = {
  Variables: {
    db: Database;
  };
};

// Create Hono app
const app = new Hono<AppEnv>();

// Database middleware - inject db into context for all routes
app.use("*", async (c, next) => {
  c.set("db", db);
  await next();
});

// Health check route (no auth required)
app.route("/health", health);

// Apply auth middleware to all /api routes
app.use("/api/*", authMiddleware());

// API routes (require auth)
app.route("/api/captures", captures);
app.route("/api/stats", stats);

// Start server
console.log(`Starting Capture API server on port ${PORT}...`);
console.log(`Database path: ${DB_PATH}`);
console.log(`Health check: http://localhost:${PORT}/health`);
console.log(`API base URL: http://localhost:${PORT}/api`);

export default {
  port: PORT,
  fetch: app.fetch,
};

// Handle graceful shutdown
process.on("SIGINT", () => {
  console.log("\nReceived SIGINT. Shutting down gracefully...");
  db.close();
  process.exit(0);
});

process.on("SIGTERM", () => {
  console.log("\nReceived SIGTERM. Shutting down gracefully...");
  db.close();
  process.exit(0);
});
