---
id: a81357de-84ae-473b-a4a7-61502d75e717
short_id: CAP-6
title: Capture CRUD routes
status: done
parent: null
dependencies:
  - CAP-3
  - CAP-4
branch: ""
revisions:
  - _tag: Git
    sha: e36857ffb7c444622133170821f9fd10bf2e3717
  - sha: d0a3b35eac947bd7e24f894fe75fef8ed7792590
    _tag: Git
created_at: 2025-12-30T21:46:48.799Z
updated_at: 2025-12-30T22:11:21.003Z
---

Implement REST API routes for capture operations.

**What needs to be done:**
- Create src/routes/captures.ts with CRUD routes
- POST /api/captures - Create new capture
- GET /api/captures - List captures with filtering
- GET /api/captures/:id - Get single capture
- DELETE /api/captures/:id - Soft delete capture

**Endpoints:**

1. `POST /api/captures`
   - Body: { content: string, title?: string, url?: string, tags?: string[] }
   - Returns: { data: capture }
   - Status: 201 Created

2. `GET /api/captures`
   - Query: ?limit=N, ?tag=name, ?search=term
   - Returns: { data: capture[] }
   - Status: 200 OK

3. `GET /api/captures/:id`
   - Returns: { data: capture } or { error: 'Not found' }
   - Status: 200 OK or 404 Not Found

4. `DELETE /api/captures/:id`
   - Returns: { data: { deleted: true } } or { error: 'Not found' }
   - Status: 200 OK or 404 Not Found

**Technical considerations:**
- Input validation before database operations
- Consistent JSON response format
- Proper HTTP status codes
- Use query functions from db/queries.ts

**Files to create:**
- src/routes/captures.ts

**Definition of done:**
- All CRUD endpoints work correctly
- Input validation implemented
- Proper status codes returned
- Error responses follow convention