#!/bin/bash

# Test script to verify the frontend and backend build and work together

set -e

echo "========================================"
echo "  Testing traverser-la-rue Frontend"
echo "========================================"
echo ""

# Build backend
echo "1. Building API..."
go build -o /tmp/traverser-la-rue-test ./... 2>&1 | grep -E "error|Error" && exit 1 || echo "   ✓ API built successfully"
echo ""

# Build and test frontend
echo "2. Building frontend (React/Vite)..."
make web-build 2>&1 | grep -E "error|Error" && exit 1 || echo "   ✓ Frontend built successfully"
echo ""

echo "3. Running frontend tests (vitest)..."
(cd web && npm test) 2>&1 | grep -E "failed" && exit 1 || echo "   ✓ Frontend tests passed"
echo ""

# Check if the built static files exist
echo "4. Checking built static files..."
for file in web/static/index.html web/static/assets; do
    if [ -e "$file" ]; then
        echo "   ✓ $file exists"
    else
        echo "   ✗ $file missing!"
        exit 1
    fi
done
echo ""

echo "========================================"
echo "  All checks passed!"
echo "========================================"
echo ""

echo "To run the application:"
echo "  export PORT=8080"
echo "  export SQLITE_PATH=./data/personal.db"
echo "  ./bin/traverser-la-rue"
echo ""
echo "Then visit: http://localhost:8080"
