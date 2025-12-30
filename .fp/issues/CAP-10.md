---
id: 72aec393-0b53-4a44-a954-f88833354d3a
short_id: CAP-10
title: Auth middleware tests
status: done
parent: null
dependencies:
  - CAP-4
branch: ""
revisions:
  - _tag: Git
    sha: cb6f383f005862c08588b881ce432d562abe83b1
  - sha: b4de4d3ead47978573f01bb6b400e3cf02b1a7dc
    _tag: Git
created_at: 2025-12-30T21:47:34.126Z
updated_at: 2025-12-30T22:30:16.182Z
---

Create tests for authentication middleware.

**What needs to be done:**
- Create tests/auth.test.ts
- Test valid bearer token acceptance
- Test invalid token rejection (401)
- Test missing auth header (401)
- Test malformed auth header (401)

**Test Cases:**
1. Valid token -> request continues (200)
2. Invalid token -> 401 Unauthorized
3. Missing Authorization header -> 401 Unauthorized
4. Missing 'Bearer ' prefix -> 401 Unauthorized
5. Empty token -> 401 Unauthorized

**Technical considerations:**
- Use bun:test
- Mock environment variable for API key
- Test middleware in isolation
- Verify error response format

**Files to create:**
- tests/auth.test.ts

**Definition of done:**
- All test cases pass
- Both happy path and error cases covered
- Tests run with 'bun test'