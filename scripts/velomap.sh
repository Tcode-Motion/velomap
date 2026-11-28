#!/usr/bin/env bash
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CLI_PATH="$(dirname "$SCRIPT_DIR")/bin/velomap.js"
if [ "$#" -eq 0 ]; then
  node "$CLI_PATH" scan .
else
  node "$CLI_PATH" "$@"
fi
