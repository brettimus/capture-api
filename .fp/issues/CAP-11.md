---
id: 264585e8-1f70-4e98-ae85-40819a7a49bc
short_id: CAP-11
title: Capture API tests
status: done
parent: null
dependencies:
  - CAP-6
branch: ""
revisions:
  - _tag: Git
    sha: 602bd1f3e57f8531139940308bb204701c82653f
  - sha: 083534b6077dc26a8b44735d85452b3461ef9acc
    _tag: Git
created_at: 2025-12-30T21:47:45.680Z
updated_at: 2025-12-30T22:26:58.988Z
---

Create tests for capture CRUD endpoints.

**What needs to be done:**
- Create tests/captures.test.ts
- Test create capture endpoint
- Test list captures endpoint with filtering
- Test get single capture endpoint
- Test delete capture endpoint
- Test error cases (404, validation)

**Test Cases:**

Create (POST /api/captures):
- Create with all fields -> 201, returns capture
- Create with minimal fields (content only) -> 201
- Create with missing content -> 400
- Create with invalid tags format -> 400

List (GET /api/captures):
- List all captures -> 200, array
- List with limit -> respects limit
- List with tag filter -> filters correctly
- List with search -> searches content

Get (GET /api/captures/:id):
- Get existing capture -> 200, capture
- Get non-existent capture -> 404

Delete (DELETE /api/captures/:id):
- Delete existing capture -> 200, { deleted: true }
- Delete non-existent -> 404
- Deleted capture not in list -> works

**Technical considerations:**
- Use bun:test
- Use in-memory database for isolation
- Set up fresh database for each test
- Include auth headers in requests

**Files to create:**
- tests/captures.test.ts

**Definition of done:**
- All happy paths tested
- All error cases tested
- Tests are isolated (don't affect each other)
- All tests pass