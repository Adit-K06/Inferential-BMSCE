#!/usr/bin/env bash
# RainDrop RAG — Backend startup script
# Usage: ./start_backend.sh [OPENWEATHER_API_KEY] [CITY] [OLLAMA_MODEL]

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$SCRIPT_DIR/backend"
VENV_DIR="$BACKEND_DIR/venv"

echo "🌧️  RainDrop RAG Backend"
echo "========================"

# Create venv if needed
if [ ! -d "$VENV_DIR" ]; then
  echo "📦 Creating Python virtual environment..."
  python3 -m venv "$VENV_DIR"
fi

# Install deps
echo "📦 Installing Python dependencies..."
"$VENV_DIR/bin/pip" install -q --upgrade pip
"$VENV_DIR/bin/pip" install -q -r "$BACKEND_DIR/requirements.txt"

# Set env vars
export OPENWEATHER_API_KEY="${1:-${OPENWEATHER_API_KEY:-}}"
export DEFAULT_CITY="${2:-${DEFAULT_CITY:-Mumbai}}"
export OLLAMA_MODEL="${3:-${OLLAMA_MODEL:-llama3}}"
export OLLAMA_BASE_URL="${OLLAMA_BASE_URL:-http://localhost:11434}"

echo ""
echo "⚙️  Config:"
echo "   City:  $DEFAULT_CITY"
echo "   Model: $OLLAMA_MODEL"
echo "   Ollama: $OLLAMA_BASE_URL"
if [ -n "$OPENWEATHER_API_KEY" ]; then
  echo "   Weather API: ✅ configured"
else
  echo "   Weather API: ⚠️  not set (using mock data)"
  echo "   → Get a free key at https://openweathermap.org/api"
  echo "   → Pass as first argument: ./start_backend.sh YOUR_API_KEY"
fi
echo ""
echo "🚀 Starting FastAPI on http://localhost:8000"
echo "   API docs: http://localhost:8000/docs"
echo ""

"$VENV_DIR/bin/uvicorn" main:app \
  --host 0.0.0.0 \
  --port 8000 \
  --reload \
  --app-dir "$BACKEND_DIR" \
  --log-level info
