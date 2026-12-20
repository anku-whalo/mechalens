#!/bin/bash
# MechaLens - HCI HA3, Group F.
# AI-generated (Claude, Anthropic, model claude-opus-5-5, 2026-12-20): one-click start script for macOS/Linux.
cd "$(dirname "$0")"
if ! command -v node >/dev/null 2>&1; then
  echo "Node.js is missing. Please install it from https://nodejs.org and run this file again."
  open https://nodejs.org 2>/dev/null
  read -n 1 -s -r -p "Press any key to close"
  exit 1
fi
[ -d node_modules ] || { echo "Installing (only needed the first time)..."; npm install; }
echo "Starting MechaLens - the browser opens automatically. Close this window to stop."
npm run dev -- --open
# End of AI-generated code
