# Security

Production founder keys never enter this repository. Phantom signs locally in the browser extension. Never provide a seed phrase or Phantom private key to scripts, support or chat. The mint account's ephemeral keypair is distinct from mint authority: possession of that account key after creation cannot mint tokens without the separately configured authority.

Local keys are under `.secrets/<network>` with directory mode 0700 and file mode 0600. Wallet key generation is forbidden on Mainnet; only an ephemeral mint-account key may be generated there. Secrets, environment files and node_modules are ignored by Git. Do not publish the local filesystem or bind the signer server to a public interface.

RPC genesis hash must match the explicit network. USDC addresses are network-specific. Classic mint ownership is checked through SPL's getMint. CPMM program/config/pool ownership and token pairs are checked before operations. Transactions simulate before devnet transmission or Phantom signature approval. Simulations are observations, not guarantees of future execution.

A directory lock serializes CLI operations. A submitted devnet signature is recorded as pending before sending bytes. A timeout leaves it pending and blocks further writes. Use transaction:reconcile to check confirmed/finalized/error/expired status before retrying. After a process crash, first confirm no process is active; remove the stale .operation-lock directory, reconcile, and inspect chain state. Never delete deployment state to retry.

Mainnet preparation requires --prepare --confirm-mainnet; irreversible authority changes additionally require --authorize-irreversible. Browser approval is separate from preparation. Transactions expire; re-prepare instead of editing signed bytes. A Phantom result must be imported with transaction:record, which compares the confirmed on-chain message with the exact preparation and rejects failures. Keep each signed preparation until its signature has been recorded.

## Dependency review

Dependencies and lockfile are pinned. The official Raydium V2 distribution has an alpha suffix. The SDK's compatibility graph currently requires web3.js 1.x. Umi components use one matching version. Updating dependencies must be followed by runtime and transaction integration tests.

The initial npm audit reported 15 affected dependency nodes (4 high, 11 moderate), including the transitive bigint-buffer native toBigIntLE buffer-overflow advisory GHSA-3gc7-fjrx-p6mg and stream-json/uuid advisories. Some suggested fixes downgrade SPL Token to incompatible releases. No forced downgrade or incompatible major override was applied. This is an unresolved production risk; review the current audit JSON and upstream resolutions before real funds are used. The signer has not been tested with a real Phantom wallet or a real mainnet signature.

No token taxes, honeypot logic, volume fabrication, pump promises, blacklist or LP disposal automation is included. Revoking mint authority does not eliminate economic concentration, metadata updates, protocol admin powers or liquidity custody risks.
