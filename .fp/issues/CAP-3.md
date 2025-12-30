---
id: 3195511b-643f-4268-be33-f98aa36cea19
short_id: CAP-3
title: Database query functions
status: in-progress
parent: null
dependencies:
  - CAP-2
branch: ""
revisions:
  sha: 2058f4abf491c2af855224c07c98abf39f822085
  _tag: Git
created_at: 2025-12-30T21:46:18.683Z
updated_at: 2025-12-30T21:57:43.023Z
---

Implement CRUD operations for captures table.

**What needs to be done:**
- Create src/db/queries.ts with database operations
- Implement createCapture function
- Implement listCaptures with filtering (limit, tag, search)
- Implement getCapture by ID
- Implement softDeleteCapture (set deleted_at)
- Implement getStats function for statistics

**Query Functions:**
1. `createCapture(content, title?, url?, tags?)` - Insert new capture with UUID
2. `listCaptures(options: {limit?, tag?, search?})` - List captures, newest first
3. `getCapture(id)` - Get single capture or null
4. `deleteCapture(id)` - Soft delete (set deleted_at timestamp)
5. `getStats()` - Return total count, this week count, top tags

**Technical considerations:**
- Use parameterized queries (no string concatenation)
- Use crypto.randomUUID() for IDs
- Filter out soft-deleted captures in list/get
- Full-text search on content field
- Tags stored as JSON array

**Files to create:**
- src/db/queries.ts

**Definition of done:**
- All CRUD operations work correctly
- Parameterized queries used throughout
- Soft delete works correctly
- Search and filtering work