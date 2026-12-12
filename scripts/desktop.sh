#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
# The desktop app's signed Node cannot load third-party native modules.
# Prefer its separate dependency runtime when available; normal installs use PATH.
ics_node_dir="${HOME}/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin"
if [[ -x "$ics_node_dir/node" ]]; then
  export PATH="$ics_node_dir:$PATH"
fi
exec pnpm run "${1:-preview}"
