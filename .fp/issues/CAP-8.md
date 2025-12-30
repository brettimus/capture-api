---
id: 9e09eeab-c80b-4e79-adce-cef7bbc68109
short_id: CAP-8
title: Main server entry point
status: done
parent: null
dependencies:
  - CAP-4
  - CAP-5
  - CAP-6
branch: ""
revisions:
  - _tag: Git
    sha: b934ecd67dd5d6b41f641d34371a6a423c903898
  - sha: c5dad21a338bff0dbee2f531dcadae514705841a
    _tag: Git
created_at: 2025-12-30T21:47:11.529Z
updated_at: 2025-12-30T22:19:04.258Z
---

Create main entry point that wires together all components.

**What needs to be done:**
- Create src/index.ts as main entry
- Initialize database on startup
- Set up Hono app with routes
- Apply auth middleware to /api/* routes
- Add health route without auth
- Start server on configured port

**Server Setup:**
1. Initialize database schema
2. Create Hono app
3. Register health route (no auth)
4. Register /api/* routes with auth middleware
5. Start server on PORT (default 3000)

**Environment Variables:**
- CAPTURE_API_KEY - API key for authentication
- CAPTURE_DB_PATH - Database file path (default ./captures.db)
- PORT - Server port (default 3000)

**Technical considerations:**
- Auto-generate API key on first run if not set
- Log startup information (port, db path)
- Handle graceful shutdown

**Files to create:**
- src/index.ts

**Definition of done:**
- Server starts successfully
- All routes are registered
- Auth middleware applied to /api/* routes
- Health check accessible without auth
- Server responds to requests