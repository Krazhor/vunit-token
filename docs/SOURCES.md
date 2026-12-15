# Official references and addresses

Reviewed 2026-12-15. Recheck program deployment, upgrade authority and config before signing real transactions. Addresses below are public identities, not secrets.

| Component | Mainnet | Devnet |
|---|---|---|
| Classic SPL Token | TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA | Same |
| Associated Token Account | ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL | Same |
| Metaplex Token Metadata | metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s | Same |
| Raydium CPMM | CPMMoo8L3F4NbTegBCKVNunggL7H1ZpdTHKxQB5qKP1C | DRaycpLY18LhpbydsBWbVJtxpNv9oXPgjRSfpF2bWpYb |
| CPMM creation fee receiver | DNXgeM9EiiaAbaWvwjHj9fQQLAX5ZsfHyvmYUNRAdNC8 | 3oE58BKVt8KuYkGxx8zBojugnymWmBiyafWgMrnb6eYy |
| Circle USDC (6 decimals) | EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v | 4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU |

- [Solana installation](https://solana.com/developers/docs/intro/installation/dependencies)
- [SPL Token CLI](https://solana.com/developers/docs/references/spl-token-cli)
- [Solana token documentation](https://solana.com/docs/tokens)
- [Metaplex fungible tokens](https://www.metaplex.com/docs/tokens/create-a-token)
- [Raydium canonical addresses](https://docs.raydium.io/reference/program-addresses)
- [Raydium CPMM initialization and minimum liquidity](https://docs.raydium.io/products/cpmm/instructions)
- [Raydium fee accounting](https://docs.raydium.io/products/cpmm/fees)
- [Official SDK V2 examples](https://github.com/raydium-io/raydium-sdk-V2-demo)
- [Official CPMM observation account source](https://github.com/raydium-io/raydium-cp-swap/blob/master/programs/cp-swap/src/states/oracle.rs)
- [Circle USDC addresses](https://developers.circle.com/stablecoins/usdc-contract-addresses)
- [Phantom signing](https://docs.phantom.com/solana/sending-a-transaction)
- [Raydium Burn & Earn](https://docs.raydium.io/user-flows/burn-and-earn)

The SDK constants were compared with the canonical Raydium address table. costs queries the selected program/config directly, checks program ownership, and reads the live creation fee. Genesis hashes pin the network independently of the RPC hostname. Persistent-storage and temporary-lock providers remain unselected; none is represented as verified.

SOL/USD reference used for the initial budget: 56.28 USD, retrieved through the market-data tool on 2026-12-15. This is a volatile conversion input, not an execution quote. Refresh it via --sol-usd before reviewing a production budget.
