---
id: aff1c278-75cd-49f4-be15-847530145d12
short_id: CAP-5
title: Health check endpoint
status: done
parent: null
dependencies:
  - CAP-1
branch: ""
revisions:
  - _tag: Git
    sha: 040ba975e5c7f78469bdff661593b719ddd2f130
  - sha: e90e1a0824bf2db1363c40832102b5c6f99db21f
    _tag: Git
created_at: 2025-12-30T21:46:38.024Z
updated_at: 2025-12-30T22:06:58.675Z
---

Implement health check endpoint (no auth required).

**What needs to be done:**
- Create src/routes/health.ts with health check route
- Implement GET /health endpoint
- Return status and timestamp
- No authentication required

**Endpoint:**
`GET /health`

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

**Technical considerations:**
- Use Hono router
- Return current ISO timestamp
- Keep response minimal

**Files to create:**
- src/routes/health.ts

**Definition of done:**
- Endpoint returns 200 with status JSON
- No auth required
- Timestamp is valid ISO format