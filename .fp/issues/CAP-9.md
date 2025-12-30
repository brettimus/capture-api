---
id: 8e835a71-5756-463a-b4ca-d8f951fbb594
short_id: CAP-9
title: MCP server implementation
status: done
parent: null
dependencies:
  - CAP-3
branch: ""
revisions:
  - _tag: Git
    sha: 4908561f16da72985158714067d1ae103df4e886
  - sha: f96c910226e3e27b7ae51a136e9d90cbd0aa0fa9
    _tag: Git
created_at: 2025-12-30T21:47:23.468Z
updated_at: 2025-12-30T22:36:03.146Z
---

Implement MCP server for Claude integration.

**What needs to be done:**
- Create src/mcp/server.ts with MCP server
- Implement list_captures tool
- Implement search_captures tool  
- Implement create_capture tool
- Use stdio transport

**MCP Tools:**

1. `list_captures`
   - Parameters: limit (optional, default 10), tag (optional)
   - Returns: List of recent captures

2. `search_captures`
   - Parameters: query (required)
   - Returns: Matching captures

3. `create_capture`
   - Parameters: content (required), title (optional), url (optional), tags (optional)
   - Returns: Created capture

**Technical considerations:**
- Use @modelcontextprotocol/sdk
- Use stdio transport for communication
- Share database code with API (import from db/queries)
- Tools should be simple wrappers around query functions
- Run as separate process

**Files to create:**
- src/mcp/server.ts

**Definition of done:**
- MCP server starts via 'bun run src/mcp/server.ts'
- All three tools work correctly
- Tools use shared database queries
- Proper MCP protocol implementation