import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { createDatabase, getDatabasePath, type Capture } from "../db/schema";
import { listCaptures, createCapture } from "../db/queries";

/**
 * MCP Server for Capture API
 * Provides tools for Claude to interact with captures
 */

// Initialize database connection
const db = createDatabase(getDatabasePath());

// Create MCP server
const server = new McpServer({
  name: "capture-api",
  version: "1.0.0",
});

/**
 * Helper to format a capture for MCP output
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

/**
 * list_captures tool
 * Get recent captures with optional filtering
 */
server.tool(
  "list_captures",
  "Get recent captures from the database. Returns newest first.",
  {
    limit: z.number().optional().default(10).describe("Maximum number of captures to return (default: 10)"),
    tag: z.string().optional().describe("Filter by tag name"),
  },
  async ({ limit, tag }) => {
    const captures = listCaptures(db, { limit, tag });

    return {
      content: [
        {
          type: "text",
          text: formatCaptures(captures),
        },
      ],
    };
  }
);

/**
 * search_captures tool
 * Full-text search across captures
 */
server.tool(
  "search_captures",
  "Search for captures by keyword. Searches in content.",
  {
    query: z.string().describe("Search query to match against capture content"),
  },
  async ({ query }) => {
    const captures = listCaptures(db, { search: query });

    return {
      content: [
        {
          type: "text",
          text: formatCaptures(captures),
        },
      ],
    };
  }
);

/**
 * create_capture tool
 * Add a new capture to the database
 */
server.tool(
  "create_capture",
  "Create a new capture in the database.",
  {
    content: z.string().describe("The main content/text of the capture"),
    title: z.string().optional().describe("Optional title for the capture"),
    url: z.string().optional().describe("Optional URL associated with the capture"),
    tags: z.array(z.string()).optional().describe("Optional array of tags"),
  },
  async ({ content, title, url, tags }) => {
    const capture = createCapture(db, {
      content,
      title: title ?? null,
      url: url ?? null,
      tags: tags ?? null,
    });

    return {
      content: [
        {
          type: "text",
          text: `Capture created successfully!\n\n${formatCapture(capture)}`,
        },
      ],
    };
  }
);

/**
 * Start the MCP server with stdio transport
 */
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Capture API MCP server started");
}

main().catch((error) => {
  console.error("Failed to start MCP server:", error);
  process.exit(1);
});
