# Metadata and assets

The final logo is pending. Add assets/logo.png using the founder-approved Venezuela outline, yellow/blue/red, eight stars, gold treatment and VUNIT lettering. No politician imagery or government affiliation is appropriate. The repository intentionally does not publish a fabricated official logo.

metadata/metadata.json contains the official English description. Website, X and Telegram are empty until actual links are supplied. An empty image is a deliberate publication blocker.

To publish, upload the final PNG through an authenticated persistent-storage provider of your choice (IPFS with durable pinning, Arweave or compatible durable storage). Record CID/transaction ID, provider terms and the quoted price. Set image to its publicly retrievable URI; upload the final JSON next, then configure METADATA_URI with its stable URI (maximum 200 bytes). No paid uploads are performed automatically. IPFS content addressing alone does not guarantee permanent availability: arrange durable pinning and independent retrieval checks.

The token:metadata command checks remote availability, name, symbol, image and disclaimer before constructing a Metaplex Token Metadata createV1 instruction for a fungible classic mint. Existing metadata must match the configured URI, identity and update authority. Name and symbol live in metadata, not in the base SPL mint layout. Metaplex program ID is listed in SOURCES.md.

The update authority remains the founder and metadata is mutable. This lets the founder change logo, description and URI later. Disclose that power publicly. Revoking mint authority does not revoke metadata update authority. Immutability would be a separate irreversible operation requiring explicit authorization and is not automatically performed.

Devnet metadata is blocked until a real test/public metadata URI is configured. A successful local unit test does not prove that Phantom or an indexer will display the identity; verify live metadata and wallet rendering after deployment. [Metaplex fungible-token guide](https://www.metaplex.com/docs/tokens/create-a-token).
