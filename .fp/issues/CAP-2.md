---
id: a4624a50-9dcc-4300-a8ac-186d4e8b0df3
short_id: CAP-2
title: Database schema and initialization
status: done
parent: null
dependencies:
  - CAP-1
branch: ""
revisions:
  - _tag: Git
    sha: 93a45d761a02d2ca8299de92178ed5b5aa802526
  - sha: 3b5bceed97d05c18e8da0edfc44a84b39dec7eca
    _tag: Git
created_at: 2025-12-30T21:46:07.197Z
updated_at: 2025-12-30T21:55:47.087Z
---

Create SQLite database schema and initialization logic.

**What needs to be done:**
- Create src/db/schema.ts with table creation
- Implement captures table with all required columns
- Create indexes for performance (created_at DESC, deleted_at)
- Add schema initialization function that runs on startup

**Database Schema:**
```sql
CREATE TABLE captures (
  id TEXT PRIMARY KEY,
  content TEXT NOT NULL,
  title TEXT,
  url TEXT,
  tags TEXT,  -- JSON array
  created_at TEXT NOT NULL,
  deleted_at TEXT
);

CREATE INDEX idx_captures_created ON captures(created_at DESC);
CREATE INDEX idx_captures_deleted ON captures(deleted_at);
```

**Technical considerations:**
- Use bun:sqlite (built-in)
- Use parameterized queries only
- Initialize schema on startup (idempotent)
- Support both file-based and in-memory database (for testing)

**Files to create:**
- src/db/schema.ts

**Definition of done:**
- Schema creates tables idempotently
- Indexes are created
- Works with both file and :memory: database