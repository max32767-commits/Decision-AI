#!/usr/bin/env bash
# Launch the Decision AI app (backend serves the frontend at http://localhost:8000).
set -euo pipefail
cd "$(dirname "$0")/backend"

if ! python3 -c "import fastapi" 2>/dev/null; then
  echo "Installing dependencies..."
  pip3 install -r requirements.txt
fi

# Set ANTHROPIC_API_KEY in the environment to enable the AI narrative layer.
exec python3 -m uvicorn app.main:app --host 0.0.0.0 --port "${PORT:-8000}"
