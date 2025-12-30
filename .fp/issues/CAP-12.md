---
id: a6f98caa-4547-43e0-a40b-c6e95bef2d1d
short_id: CAP-12
title: API key generation on first run
status: todo
parent: null
dependencies:
  - CAP-8
branch: ""
revisions: null
created_at: 2025-12-30T21:47:57.502Z
updated_at: 2025-12-30T21:47:57.502Z
---

Implement automatic API key generation on first run.

**What needs to be done:**
- Check if CAPTURE_API_KEY is set on startup
- If not set, generate a secure random key
- Save generated key to .env file
- Log the generated key to console (first run only)
- Update .env.example with placeholder

**Key Generation:**
- Generate cryptographically secure random key
- Use format: cap_xxxxxxxxxxxxxxxxxxxx (32 chars)
- Append to .env file if file exists, create if not

**Technical considerations:**
- Use crypto.randomUUID() or similar for randomness
- Only generate once (check file first)
- Clear console message about where key is stored
- Don't overwrite existing .env values

**Files to modify:**
- src/index.ts (add key generation logic)
- .env.example (add template)

**Definition of done:**
- Key generated on first run if not exists
- Key saved to .env file
- Server uses generated key for auth
- Clear console output about key location