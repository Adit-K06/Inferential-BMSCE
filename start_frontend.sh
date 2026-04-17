#!/usr/bin/env bash
# RainDrop RAG — Frontend startup script

set -e
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
FRONTEND_DIR="$SCRIPT_DIR/frontend"

echo "🎨 RainDrop RAG Frontend"
echo "========================"
echo "🚀 Starting Vite dev server on http://localhost:5173"
echo ""

npm run dev --prefix "$FRONTEND_DIR"
