# Deployment

## Environment

This project is in /root/repos/Soluciones/PABLO/VUNIT. The environment inspection is saved in environment.json. Existing Node 20.20.0, npm 10.8.2, Git and compiler prerequisites were retained. Rust and Solana were found/activated through official installers and are now available. setup.sh checks installed tools and installs project dependencies only when node_modules is missing.

For a new environment, inspect first. Official installers: https://sh.rustup.rs and https://release.anza.xyz/stable/install. Follow https://solana.com/developers/docs/intro/installation/dependencies. If only PATH is missing, use:

```bash
export PATH="$HOME/.cargo/bin:$HOME/.local/share/solana/install/active_release/bin:$PATH"
```

## Devnet resume

1. Run wallet:create and balances with --network devnet. The technical address is in deployments/devnet/deployment.json.
2. Fund test SOL through https://faucet.solana.com when wallet:fund returns 410. The RPC faucet is closed; this was observed during implementation. There is no automatic faucet bypass.
3. Obtain 100 test USDC at the official Circle devnet mint, using https://faucet.circle.com. Inspect decimals, mint and token-account owner before depositing.
4. Run token:create and token:mint. Repeating these commands inspects existing state; it must not create another mint or issue another 10,000 tokens.
5. Supply the final logo and persistent metadata JSON, set METADATA_URI, run token:metadata and token:verify.
6. Obtain explicit irreversible-revocation authorization before running token:revoke-authorities --authorize-irreversible. No revocation was performed during implementation.
7. Run pool:estimate, pool:create, dashboard, pool:position and token:verify. Require exact initial reserves, 9,000 remaining founder VUNIT, correct LP custody and null mint/freeze authorities. Record the signatures.
8. Test future adds and withdrawal preparation using test assets. swap:simulate is a fee-aware mathematical quote, not a signed RPC simulation of an executable swap.

Never mark Devnet acceptance complete before these chain observations exist. See STATUS.md for unfulfilled acceptance criteria.

## Mainnet preparation and Phantom

Mainnet is opt-in and always separate. Set PHANTOM_PUBLIC_KEY and MAINNET_RPC_URL in a local .env. The public address must be controlled by Phantom; do not export its secret key. Confirm USDC and program IDs against current official references and the RPC genesis hash. Resolve dependency risks and complete Devnet integration first.

After explicit approval to prepare a production operation:

```bash
npm run token:create -- --network mainnet --prepare --confirm-mainnet
npm run signer
```

Open http://127.0.0.1:8787 with Phantom available. The server binds only loopback and serves an allowlist of public files. Connect the configured founder, review consequences and every instruction, simulate, check the explicit authorization box and approve in Phantom. Mainnet funds are only spent if the user approves that transaction. No approval has been given or requested to execute Mainnet during implementation.

Copy the returned signature and run:

```bash
npm run transaction:record -- --network mainnet --signature SIGNATURE
```

This checks success and the exact transaction message. Proceed operation by operation: token:create, token:mint, token:metadata, explicit-authorized token:revoke-authorities, then pool:create. Each preparation has an expiring blockhash: prepare again and reload if expired. A simulation failure must be resolved before signing. Do not refresh a partially signed mint transaction in the browser because it would invalidate its mint-account signature.

pool:add-liquidity uses the same preparation/signature route. pool:withdraw-prepare exports an unsigned transaction without broadcasting; a real withdrawal needs a separate reviewed and explicitly authorized process. No withdrawal is performed automatically by the review page.

## Budget

Run costs --network mainnet --sol-usd CURRENT_PRICE to refresh. cost-estimate.json records a live RPC observation, the exact queried fee config and an explicitly supplied SOL/USD price. Account rents use the pinned SDK layouts; observation account size 4075 comes from official CPMM source. Optional account creation and final transaction simulation can change totals. Storage is not priced until the final files and provider are selected. No lock fee is included because none was selected.

The 100 USDC are initial pool capital and remain separate from SOL deployment costs. Nominal 200 USDC TVL includes the VUNIT side marked at the initial reserve ratio; it does not mean the founder deposited 200 USDC. finalTotal remains null until every external and transaction cost is known. No quote is an authorization to spend.
