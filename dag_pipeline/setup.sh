#!/usr/bin/env bash
# One-click installer & API configuration helper for the DAG Open-Source Pipeline.
# Usage:
#   bash dag_pipeline/setup.sh                      # install deps + interactive API wizard
#   bash dag_pipeline/setup.sh --preset openai-only --openai-key sk-...
#   bash dag_pipeline/setup.sh --check              # verify environment only
set -euo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PYTHON="${PYTHON:-python3}"

SKIP_INSTALL=0
CHECK_ONLY=0
CONFIG_ARGS=()

for arg in "$@"; do
  case "$arg" in
    --skip-install) SKIP_INSTALL=1 ;;
    --check) CHECK_ONLY=1 ;;
    *) CONFIG_ARGS+=("$arg") ;;
  esac
done

if [[ "$CHECK_ONLY" -eq 1 ]]; then
  exec "$PYTHON" "$DIR/configure.py" --check
fi

if [[ "$SKIP_INSTALL" -eq 0 ]]; then
  echo "[1/3] Installing Python dependencies from dag_pipeline/requirements.txt ..."
  "$PYTHON" -m pip install -q -r "$DIR/requirements.txt"

  echo "[2/3] Ensuring Playwright Chromium browser is installed ..."
  "$PYTHON" -m playwright install chromium
fi

echo "[3/3] Configuring Dreamer & Realizer APIs ..."
if [[ "${#CONFIG_ARGS[@]}" -gt 0 ]]; then
  "$PYTHON" "$DIR/configure.py" "${CONFIG_ARGS[@]}"
elif [[ ! -f "$DIR/.env" && ! -t 0 ]]; then
  cp "$DIR/.env.example" "$DIR/.env"
  echo "Copied $DIR/.env.example -> $DIR/.env (fill in your API keys or run: python3 dag_pipeline/configure.py)"
  "$PYTHON" "$DIR/configure.py" --check
else
  "$PYTHON" "$DIR/configure.py"
fi
