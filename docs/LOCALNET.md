# Local validator and programmatic funding

## Network separation

Localnet is a validator running on this WSL machine at http://127.0.0.1:8899. Its SOL and tokens have no financial value and cannot fund public Devnet or Mainnet. A successful local transaction is not evidence of a public deployment.

The project now accepts --network localnet explicitly; Devnet remains the default. Keys and deployment records are separate under .secrets/localnet and deployments/localnet. Local RPC URLs must use loopback. The local genesis hash is pinned after startup and verified by all writes. A changed ledger requires explicitly archiving local state, not silently reusing old deployment addresses.

## Reproduce

Start the validator in a dedicated terminal:

```bash
npm run localnet:start
```

The startup script reuses .localnet/ledger and never resets it automatically. It clones the Raydium CPMM and Metaplex programs, the CPMM fee tier and fee receiver from public Devnet. The cloned executable/configuration is a point-in-time local fixture; no public-chain state is modified.

In another terminal:

```bash
npm run localnet:pin
npm run wallet:create -- --network localnet
# For a new ledger/wallet, fund its printed public address:
solana airdrop 100 LOCAL_WALLET_ADDRESS --url http://127.0.0.1:8899
npm run token:create -- --network localnet
npm run token:mint -- --network localnet
npm run token:verify -- --network localnet
npm run test:localnet
npm run balances -- --network localnet
```

Do not reset the ledger while keeping its deployment records. Stop it with Ctrl+C in its dedicated terminal, and resume it with localnet:start. Local validator ledger files and keys are excluded from Git.

## Observed local results

The wallet received 100 local SOL. Classic SPL mint 24TDiLM8dPp5xiJPqYvF6kQuUtk2Rp3yxfuY1ALNrXpr was created with nine decimals and no freeze authority. Exactly 10000000000000 base units (10,000 VUNIT) were issued to the local founder ATA. Repeating token:create and token:mint preserved the same mint, supply and signatures. See deployments/localnet/verification.json for the exact chain observations and signatures.

Mint authority has deliberately not been revoked. The local CPMM pool has now been created and verified with the explicitly disclosed local test exception below. Metadata remains pending. MOCK-USDC is a local test asset, not Circle-issued USDC. LP tokens were received by the local founder; none were burned, transferred or locked.

## Public Devnet funding attempts

The exact `solana airdrop 2 ADDRESS --url devnet` command failed. The CLI reports a generic rate-limit-like error, while direct RPC returns HTTP 410 confirming the public RPC faucet is closed.

The original devnet-pow 0.1.4 lockfile contains an older wasm-bindgen incompatible with the current compiler. Installing with the scoped Rust 1.75.0 toolchain succeeds, without changing the default stable toolchain:

```bash
npm run devnet:pow:install
npm run devnet:pow:status
npm run devnet:pow:mine
```

The mine wrapper uses the exact suggested parameters `-d 3 --reward 0.02 --no-infer -t 5000000000`, explicit public Devnet and the separate technical wallet key. The binary checks the Devnet genesis itself. Its source requests an RPC airdrop when the payer has fewer than 5000 lamports; that bootstrap call fails for this empty wallet. Separately, get-faucet showed the requested difficulty-3, 0.02-SOL reward faucet at 6yvwhesLJeE8fNWviosRoUtBP3VFUXE7SEhSP9fFRJ3Z currently holds 0 SOL. Compilation success therefore does not mean funding success.

No web faucet automation, CAPTCHA workaround, mainnet operation or unrelated-wallet funding was used.

References: [Solana devnet SOL guide](https://solana.com/developers/cookbook/development/airdrops-and-faucets), [PoW client source](https://github.com/jarry-xiao/proof-of-work-faucet). Actual reports are in deployments/devnet/funding-status.json and deployments/localnet/.


## CPMM pool verification

The local quote-asset command atomically creates a classic 6-decimal mint and issues exactly 100 MOCK-USDC. Repeating it verifies the same mint and supply and does not replenish spent balances.

```bash
npm run localnet:usdc:create -- --network localnet
npm run localnet:pool:create
npm run pool:status -- --network localnet
npm run test:localnet
npm run test:localnet:swaps
```

Local pool F7fxrf1KzMFyUDNiKZVCEChJfT6TEhSULBFu4xxMtL5F contains exactly 1,000 VUNIT and 100 MOCK-USDC, at a 0.10 reserve ratio. Founder balance is 9,000 VUNIT. The founder owns 9,999,999,900 raw LP units, all circulating LP; pool accounting includes another 100 raw minimum-liquidity units. Effective founder participation is 99.999999%. The LP account is owned by the founder, unfrozen and has no delegate. There is no LP custody lock.

Mint authority is still present. The fixture command uses --allow-local-mint-authority, which is permitted only with --network localnet and a pinned loopback genesis. It never relaxes the fixed-supply requirement on Devnet or Mainnet. No irreversible revocation was performed to run this test. The local fixture therefore tests liquidity mechanics, not final production issuance governance.

The fee configuration is read directly from its cloned on-chain account, avoiding a dependency on the Raydium listing API. Trade fee is 0.25%; the protocol and fund receive 12% and 4% of that fee respectively. The LP remainder stays in reserves. Recorded pool data includes fees and the correct accounting denominator.

Integration checks compare raw vault balances, founder balances, LP supply/ownership, minimum liquidity and repeated commands. Buy and sell mathematical quotes are also compared against the official Raydium SDK. A signed sell transaction for 100 VUNIT was simulated through the cloned CPMM program: it would receive 9.070243 MOCK-USDC. It was not broadcast, and actual balances were verified unchanged. No wash trading or artificial public volume was created.

Reports: deployments/localnet/pool-verification.json, swap-verification.json and verification.json. All contain public observations only.
