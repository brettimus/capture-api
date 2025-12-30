#!/bin/bash
# Environment setup script for Capture API

set -e

echo "Setting up Capture API development environment..."

# Install dependencies
echo "Installing dependencies..."
bun install

# Run type check
echo "Running type check..."
bun run typecheck || echo "Note: typecheck script may not exist yet"

# Run tests (if they exist)
echo "Running tests..."
bun test || echo "Note: no tests exist yet"

# Start development server
echo ""
echo "========================================"
echo "Setup complete!"
echo ""
echo "To start the development server:"
echo "  bun run dev"
echo ""
echo "The API will be available at:"
echo "  http://localhost:3000"
echo ""
echo "API Key will be auto-generated on first run"
echo "and saved to .env file"
echo "========================================"
