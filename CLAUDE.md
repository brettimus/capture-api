# Capture API - Agent Instructions

## Tech Stack

- **Runtime**: Bun (not Node.js)
- **Framework**: Hono - use `bun add hono`
- **Database**: bun:sqlite (built-in, no external dependency)
- **MCP**: @modelcontextprotocol/sdk
- **Testing**: bun:test

## Conventions

### Code Style
- TypeScript strict mode
- Functional style where possible
- Keep files focused (single responsibility)
- No classes unless necessary

### API Design
- RESTful conventions
- JSON responses with consistent structure: `{ data: ... }` or `{ error: ... }`
- Proper HTTP status codes
- Validate input before database operations

### Database
- Use parameterized queries (no string concatenation)
- Initialize schema on startup
- Use UUIDs for IDs (`crypto.randomUUID()`)

### Error Handling
- Return proper HTTP error codes
- Include meaningful error messages
- Don't expose internal errors to clients

### Testing
- Test happy paths and error cases
- Use in-memory database for tests
- Test auth middleware separately

## Task Tracking

- Use `fp issue list` to see available tasks
- Update status with `fp issue update --status in-progress <id>` before starting
- Mark complete with `fp issue update --status done <id>` when finished
- Work on tasks in dependency order

## MCP Implementation Notes

- MCP server runs as separate process
- Use stdio transport
- Tools should be simple wrappers around API logic
- Share database connection code between API and MCP
