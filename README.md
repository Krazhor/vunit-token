# Venezuela Unida · VUNIT

**One Nation. One People. One Future.**

Independent cultural and political-themed meme token on Solana. This repository prepares a classic SPL token and a founder-owned Raydium CPMM VUNIT/USDC position. No production transaction is sent automatically.

Venezuela Unida ($VUNIT) is an independent digital token inspired by Venezuelan national identity, unity, and a shared future beyond political divisions. VUNIT is not affiliated with any government, political party, or political leader. It does not represent ownership of real-world assets or guarantee financial returns.

## Current status

Implementation and local tests exist. **The token and pool have not been deployed or verified on Devnet.** The official RPC faucet returned HTTP 410 and directed funding to https://faucet.solana.com. The technical wallet has zero SOL. A separate Localnet CPMM pool has been verified with 1,000 VUNIT + 100 MOCK-USDC; it is not a public launch. The final logo, persistent metadata URI and explicit authority-revocation authorization remain pending. The production Phantom public address has been recorded; no private key was imported. See [STATUS.md](docs/STATUS.md).

## Token configuration

| Item | Configuration |
|---|---|
| Name / symbol | Venezuela Unida / VUNIT |
| Program | Classic SPL Token |
| Supply / decimals | 10,000 / 9 |
| Exact base supply | 10,000,000,000,000 |
| Initial issuance | 100% to founder |
| Founder reserve after initial pool | 9,000 VUNIT (90%) |
| Initial pool | 1,000 VUNIT + 100 USDC |
| Initial marginal price | 0.10 USDC/VUNIT |
| Nominal FDV / pool TVL | 1,000 / 200 USDC |
| Freeze authority | Absent from mint creation |
| Mint authority | Explicit irreversible revocation after metadata verification |
| Liquidity lock | None implemented or authorized |

The 1,000 USDC FDV and 900 USDC nominal founder balance are spot valuations, **not cash available for redemption**. Initial USDC reserves are only 100 USDC. LP custody does not entitle the founder to all buyer payments or all future liquidity. See [LIQUIDITY.md](docs/LIQUIDITY.md).

## Quick start

```bash
# Run these commands from the project root
npm run setup
cp .env.example .env
chmod 600 .env
npm run wallet:create -- --network devnet
npm run wallet:fund -- --network devnet
```

If RPC funding is unavailable, use the official faucet with the public technical address printed by `wallet:create`. Never enter production secrets. Obtain test USDC for the Circle devnet mint from https://faucet.circle.com. Test USDC has no dollar backing or financial value.

After funding:

```bash
npm run token:create -- --network devnet
npm run token:mint -- --network devnet
# Upload the final image/metadata and configure METADATA_URI first:
npm run token:metadata -- --network devnet
npm run token:verify -- --network devnet
# Only after explicit approval for irreversible revocation:
npm run token:revoke-authorities -- --network devnet --authorize-irreversible
npm run pool:estimate -- --network devnet
npm run pool:create -- --network devnet
npm run dashboard -- --network devnet
```

## Commands

All CLI commands accept `--network devnet|mainnet`; devnet is the default. `setup`, `test`, `typecheck` and `signer` operate locally.

| Command | Purpose |
|---|---|
| `check:environment` | Inspect installed tooling and disk |
| `wallet:create`, `wallet:fund` | Separate devnet wallet and test SOL |
| `token:create`, `token:mint` | Create classic mint, ATA and exact initial issuance |
| `token:metadata`, `token:verify` | Metaplex metadata and on-chain supply/authority checks |
| `token:revoke-authorities` | Requires `--authorize-irreversible` |
| `pool:estimate`, `costs` | Read live rents and pool creation fee; optional `--sol-usd PRICE` |
| `pool:create` | Founder-funded initial CPMM liquidity; requires fixed supply |
| `pool:status`, `pool:price`, `pool:position`, `pool:fees` | Live reserves, price, LP ownership and fee configuration |
| `pool:add-liquidity` | `--vunit AMOUNT --slippage-bps 50`; contributes both sides |
| `pool:withdraw-prepare` | `--lp-base-units INTEGER`; prepares but never broadcasts a withdrawal |
| `swap:simulate` | `--direction buy|sell --amount DECIMAL --slippage-bps 50`; mathematical quote only |
| `balances`, `dashboard` | Founder balances and consolidated state |
| `transaction:reconcile` | Resolve a previously submitted devnet transaction |
| `transaction:record` | Verify and record a Phantom signature against the exact prepared message |
| `signer` | Local production transaction review at http://127.0.0.1:8787 |
| `typecheck`, `test` | TypeScript checks and integer/safety tests |

Mainnet mutations require **both** `--prepare --confirm-mainnet`, and only generate a transaction for review in Phantom. Supply revocation also requires `--authorize-irreversible`. The CLI cannot sign as the mainnet founder or broadcast production mutations. See [DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Architecture

`src/` owns reusable token, pool, cost and transaction services. A single typed CLI dispatches operations rather than duplicating logic in many scripts. `signer/` is a minimal local review interface; no private keys or signing backend are exposed. `config/` separates networks; `deployments/` stores public addresses, signatures and cost observations. `.secrets/` is ignored and restricted to local keys.

The official Raydium V2 SDK is currently published with an `alpha` version suffix; the exact version is pinned in package-lock.json. It uses the maintained web3.js 1.x compatibility API; mixing its dependency graph with web3.js 3.x is unsupported. Metaplex Umi components are kept on the same version. Production remains gated on integration testing and dependency risk review; see [SECURITY.md](docs/SECURITY.md).

## Documentation

- [Tokenomics](docs/TOKENOMICS.md)
- [Liquidity custody, fees and risks](docs/LIQUIDITY.md)
- [Security and dependencies](docs/SECURITY.md)
- [Deployment and production signing](docs/DEPLOYMENT.md)
- [Metadata publication](docs/METADATA.md)
- [Listing procedure](docs/LISTING.md)
- [Official sources and verified addresses](docs/SOURCES.md)
- [Mainnet cost observation](deployments/mainnet/cost-estimate.json)

## Public website

A static public presentation is in [web/](web/README.md). Build a hosting-safe ZIP with `npm run web:package`, preview with `npm run web:preview`, and validate with `npm run web:test`. No private keys, administrative signer, wallet SDK or backend are included. The public presentation is hosted at https://venezuela-unida.panamericaoo.workers.dev/. Updated local report packages are published manually; they may be newer than the currently hosted version.

## Local validator alternative

The project also supports explicit `--network localnet`, with isolated keys, deployment records and a pinned loopback-only genesis. Run `npm run localnet:start`, then `npm run localnet:pin`. The local wallet was funded with 100 local SOL and issued exactly 10,000 VUNIT; `npm run test:localnet` verifies the supply and repeat-command idempotency. Public Devnet funding remains unavailable. See [LOCALNET.md](docs/LOCALNET.md) for reproducible commands and the successful scoped installation of devnet-pow.
