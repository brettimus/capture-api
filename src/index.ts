import { Hono } from "hono";
import { createDatabase, getDatabasePath } from "./db/schema";
import { authMiddleware } from "./middleware/auth";
import { health } from "./routes/health";
import { captures } from "./routes/captures";
import { stats } from "./routes/stats";
import type { Database } from "bun:sqlite";
import { existsSync, readFileSync, writeFileSync, appendFileSync } from "fs";
import { join } from "path";

/**
 * Main entry point for the Capture API.
 * Initializes database, sets up routes, and starts the server.
 */

/**
 * Generate a cryptographically secure API key.
 * Format: cap_xxxxxxxxxxxxxxxxxxxx (32 characters total, 28 random hex chars)
 * @returns A new API key string
 */
function generateApiKey(): string {
  const randomBytes = crypto.getRandomValues(new Uint8Array(14));
  const hex = Array.from(randomBytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return `cap_${hex}`;
}

/**
 * Check if an API key exists in the .env file.
 * @param envPath - Path to the .env file
 * @returns true if CAPTURE_API_KEY is set with a non-empty value
 */
function hasApiKeyInEnv(envPath: string): boolean {
  if (!existsSync(envPath)) return false;
  const content = readFileSync(envPath, "utf-8");
  const match = content.match(/^CAPTURE_API_KEY=(.+)$/m);
  return match !== null && match[1].trim().length > 0;
}

/**
 * Save the API key to the .env file.
 * Creates the file if it doesn't exist, or appends/updates if it does.
 * @param envPath - Path to the .env file
 * @param apiKey - The API key to save
 */
function saveApiKeyToEnv(envPath: string, apiKey: string): void {
  if (!existsSync(envPath)) {
    writeFileSync(envPath, `CAPTURE_API_KEY=${apiKey}\n`);
  } else {
    const content = readFileSync(envPath, "utf-8");
    if (content.includes("CAPTURE_API_KEY=")) {
      // Replace existing empty or placeholder value
      const updated = content.replace(/^CAPTURE_API_KEY=.*$/m, `CAPTURE_API_KEY=${apiKey}`);
      writeFileSync(envPath, updated);
    } else {
      // Append to file
      const separator = content.endsWith("\n") ? "" : "\n";
      appendFileSync(envPath, `${separator}CAPTURE_API_KEY=${apiKey}\n`);
    }
  }
}

/**
 * Ensure an API key exists, generating one if needed.
 * @returns The API key (either existing or newly generated)
 */
function ensureApiKey(): string {
  // Check if already set in environment
  if (process.env.CAPTURE_API_KEY) {
    return process.env.CAPTURE_API_KEY;
  }

  const envPath = join(process.cwd(), ".env");

  // Check if key exists in .env file
  if (hasApiKeyInEnv(envPath)) {
    // Load from file (Bun should auto-load .env, but let's be safe)
    const content = readFileSync(envPath, "utf-8");
    const match = content.match(/^CAPTURE_API_KEY=(.+)$/m);
    if (match) {
      const key = match[1].trim();
      process.env.CAPTURE_API_KEY = key;
      return key;
    }
  }

  // Generate new key
  const newKey = generateApiKey();
  saveApiKeyToEnv(envPath, newKey);

  // Set in environment for this process
  process.env.CAPTURE_API_KEY = newKey;

  // Log the generated key prominently (first run only)
  console.log("\n╔══════════════════════════════════════════════════════════════╗");
  console.log("║                   API KEY GENERATED                          ║");
  console.log("╠══════════════════════════════════════════════════════════════╣");
  console.log(`║  Your API key: ${newKey}                        ║`);
  console.log("║                                                              ║");
  console.log(`║  Saved to: ${envPath.padEnd(44)}     ║`);
  console.log("║                                                              ║");
  console.log("║  Use this key in your Authorization header:                  ║");
  console.log(`║  Authorization: Bearer ${newKey}                ║`);
  console.log("╚══════════════════════════════════════════════════════════════╝\n");

  return newKey;
}

// Environment configuration
const PORT = parseInt(process.env.PORT || "3000", 10);
const DB_PATH = getDatabasePath();

// Ensure API key exists (generate if needed)
ensureApiKey();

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
