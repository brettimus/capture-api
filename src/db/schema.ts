import { Database } from "bun:sqlite";

/**
 * Database schema for the Capture API.
 * Uses SQLite via bun:sqlite for persistence.
 */

export interface Capture {
  id: string;
  content: string;
  title: string | null;
  url: string | null;
  tags: string | null; // JSON array stored as string
  created_at: string;
  deleted_at: string | null;
}

/**
 * SQL statements for schema initialization
 */
const CREATE_CAPTURES_TABLE = `
CREATE TABLE IF NOT EXISTS captures (
  id TEXT PRIMARY KEY,
  content TEXT NOT NULL,
  title TEXT,
  url TEXT,
  tags TEXT,
  created_at TEXT NOT NULL,
  deleted_at TEXT
)`;

const CREATE_CREATED_AT_INDEX = `
CREATE INDEX IF NOT EXISTS idx_captures_created ON captures(created_at DESC)`;

const CREATE_DELETED_AT_INDEX = `
CREATE INDEX IF NOT EXISTS idx_captures_deleted ON captures(deleted_at)`;

/**
 * Initialize the database schema.
 * Creates tables and indexes if they don't exist (idempotent).
 *
 * @param db - SQLite database instance
 */
export function initializeSchema(db: Database): void {
  db.run(CREATE_CAPTURES_TABLE);
  db.run(CREATE_CREATED_AT_INDEX);
  db.run(CREATE_DELETED_AT_INDEX);
}

/**
 * Create a new database connection.
 *
 * @param dbPath - Path to the database file, or ":memory:" for in-memory database
 * @returns Initialized database connection
 */
export function createDatabase(dbPath: string = ":memory:"): Database {
  const db = new Database(dbPath);
  initializeSchema(db);
  return db;
}

/**
 * Get the database path from environment or use default.
 *
 * @returns Database path from CAPTURE_DB_PATH env var or default "./captures.db"
 */
export function getDatabasePath(): string {
  return process.env.CAPTURE_DB_PATH || "./captures.db";
}
