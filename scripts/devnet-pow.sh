#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
export PATH="$HOME/.cargo/bin:$PATH"
vunit_tools_root="$HOME/.local/share/vunit-tools"
vunit_pow_bin="$vunit_tools_root/bin/devnet-pow"
if [ "${1:-mine}" = install ]; then
  if [ ! -x "$vunit_pow_bin" ]; then
    rustup toolchain install 1.75.0 --profile minimal
    cargo +1.75.0 install devnet-pow --version 0.1.4 --locked --root "$vunit_tools_root"
  fi
  exec "$vunit_pow_bin" --version
fi
if [ ! -x "$vunit_pow_bin" ]; then
  echo 'Run npm run devnet:pow:install first.' >&2
  exit 1
fi
if [ ! -f .secrets/devnet/wallet.json ]; then
  echo 'Run npm run wallet:create -- --network devnet first.' >&2
  exit 1
fi
if [ "${1:-mine}" = status ]; then
  exec "$vunit_pow_bin" --url https://api.devnet.solana.com --keypair-path "$PWD/.secrets/devnet/wallet.json" get-faucet -d 3 --reward 0.02
fi
# Exactly the developer faucet's suggested PoW parameters, with explicit devnet and technical key.
exec "$vunit_pow_bin" --url https://api.devnet.solana.com --keypair-path "$PWD/.secrets/devnet/wallet.json" mine -d 3 --reward 0.02 --no-infer -t 5000000000
