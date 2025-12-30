---
id: 940c763a-d488-474c-a273-4ee5c937bab8
short_id: CAP-4
title: API key authentication middleware
status: done
parent: null
dependencies:
  - CAP-1
branch: ""
revisions:
  - _tag: Git
    sha: 1c8723c3890e912b1d07e9727b29f6b76aed826a
  - sha: be17a29c8eed3269ce0d2b5034d2d68307c7f546
    _tag: Git
created_at: 2025-12-30T21:46:30.363Z
updated_at: 2025-12-30T22:03:45.747Z
---

Implement bearer token authentication for API routes.

**What needs to be done:**
- Create src/middleware/auth.ts with auth middleware
- Read API key from CAPTURE_API_KEY environment variable
- Validate Authorization: Bearer <key> header
- Return 401 for missing or invalid token
- Export middleware for use in routes

**Authentication Flow:**
1. Check for Authorization header
2. Validate Bearer token format
3. Compare token with CAPTURE_API_KEY env var
4. Return 401 with error message if invalid
5. Continue to route handler if valid

**Technical considerations:**
- Use Hono middleware pattern
- Return JSON error responses: { error: 'message' }
- Proper HTTP status codes (401 Unauthorized)
- Don't expose internal details in error messages

**Files to create:**
- src/middleware/auth.ts

**Definition of done:**
- Middleware validates bearer tokens
- Returns 401 for invalid/missing auth
- Works with Hono router
- Error responses follow API conventions