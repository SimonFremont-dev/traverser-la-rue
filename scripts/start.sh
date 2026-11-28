#!/bin/bash

# traverser-la-rue start script
# Builds the Go API and the React frontend (Vite), then starts the server

set -e

echo "========================================"
echo "  traverser-la-rue - Starting Application"
echo "========================================"
echo ""

# Build the API
echo "Building API..."
go build -o bin/traverser-la-rue ./cmd/traverser-la-rue
echo "✓ API built"
echo ""

# Build the frontend (outputs web/static, served by the API at /static/)
echo "Building frontend..."
make web-build
echo "✓ Frontend built"
echo ""

# Set default configuration
export PORT=${PORT:-8080}
export SQLITE_PATH=${SQLITE_PATH:-data/personal.db}

# Start the server
echo "Starting server on port $PORT..."
echo "Access the application at: http://localhost:$PORT"
echo ""

./bin/traverser-la-rue
