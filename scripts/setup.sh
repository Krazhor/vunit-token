#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
export PATH="$HOME/.cargo/bin:$HOME/.local/share/solana/install/active_release/bin:$PATH"
# Inspect before installing; never update system components automatically.
for tool in node npm git rustc cargo solana spl-token cc pkg-config; do
  if command -v "$tool" >/dev/null 2>&1; then "$tool" --version | head -n1; else echo "Missing: $tool. See docs/DEPLOYMENT.md" >&2; fi
done
if [ ! -d node_modules ]; then npm ci; fi
npm run typecheck
npm test
