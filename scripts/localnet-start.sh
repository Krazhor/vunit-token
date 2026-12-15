#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
export PATH="$HOME/.local/share/solana/install/active_release/bin:$PATH"
mkdir -p .localnet
chmod 700 .localnet
# Resume an existing ledger; never silently reset deployment state or test balances.
exec solana-test-validator \
  --ledger .localnet/ledger \
  --bind-address 127.0.0.1 \
  --rpc-port 8899 \
  --faucet-port 9900 \
  --url https://api.devnet.solana.com \
  --clone-upgradeable-program DRaycpLY18LhpbydsBWbVJtxpNv9oXPgjRSfpF2bWpYb \
  --clone-upgradeable-program metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s \
  --clone 5MxLgy9oPdTC3YgkiePHqr3EoCRD9uLVYRQS2ANAs7wy \
  --clone 3oE58BKVt8KuYkGxx8zBojugnymWmBiyafWgMrnb6eYy
