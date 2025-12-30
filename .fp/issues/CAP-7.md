---
id: 904a1359-c20e-424a-b041-af1df93f77d1
short_id: CAP-7
title: Stats endpoint
status: in-progress
parent: null
dependencies:
  - CAP-6
branch: ""
revisions:
  sha: db890bf302219ea1e062a0d022c125438524eb37
  _tag: Git
created_at: 2025-12-30T21:47:00.178Z
updated_at: 2025-12-30T22:13:30.943Z
---

Implement statistics endpoint for capture analytics.

**What needs to be done:**
- Add GET /api/stats endpoint to routes
- Return total capture count
- Return captures this week count
- Return top tags with counts

**Endpoint:**
`GET /api/stats`

**Response:**
```json
{
  "data": {
    "total": 42,
    "thisWeek": 7,
    "topTags": [
      { "tag": "reading", "count": 15 },
      { "tag": "ideas", "count": 8 }
    ]
  }
}
```

**Technical considerations:**
- Requires authentication (use auth middleware)
- Calculate 'this week' from current date
- Parse tags JSON to aggregate counts
- Sort tags by count descending

**Files to modify:**
- src/routes/captures.ts (or create src/routes/stats.ts)
- src/db/queries.ts (add getStats function if not exists)

**Definition of done:**
- Stats endpoint returns correct counts
- Top tags are properly aggregated
- 'This week' calculation is accurate
- Auth required for endpoint