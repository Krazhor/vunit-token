import { PublicKey, SystemProgram, Transaction } from '@solana/web3.js';
import { MINT_SIZE, TOKEN_PROGRAM_ID, getMint, getAccount, getAssociatedTokenAddressSync, createInitializeMintInstruction, createAssociatedTokenAccountIdempotentInstruction, createMintToCheckedInstruction, createSetAuthorityInstruction, AuthorityType } from '@solana/spl-token';
import { createUmi } from '@metaplex-foundation/umi-bundle-defaults';
import { mplTokenMetadata, createV1, TokenStandard, fetchMetadataFromSeeds } from '@metaplex-foundation/mpl-token-metadata';
import { publicKey, createSignerFromKeypair, signerIdentity, percentAmount, createNoopSigner } from '@metaplex-foundation/umi';
import { toWeb3JsInstruction } from '@metaplex-foundation/umi-web3js-adapters';
import { connection, owner, key, state, save, send, mintAddress, network, assertNetwork } from './runtime.js';
import { SUPPLY } from './math.js';
export async function createToken() {
  await assertNetwork(); const s = state(); const mint = key('mint');
  if (s.mint && s.mint !== mint.publicKey.toBase58()) throw new Error('Mint key differs from deployment');
  s.mint = mint.publicKey.toBase58(); s.founder = owner().toBase58(); save(s);
  if (await connection.getAccountInfo(mint.publicKey)) { await verifyToken(false); return; }
  const tx = new Transaction().add(SystemProgram.createAccount({ fromPubkey: owner(), newAccountPubkey: mint.publicKey, space: MINT_SIZE, lamports: await connection.getMinimumBalanceForRentExemption(MINT_SIZE), programId: TOKEN_PROGRAM_ID }), createInitializeMintInstruction(mint.publicKey, 9, owner(), null));
  await send('token:create', tx, [mint]);
}
export async function mintSupply() {
  await assertNetwork(); const mint = mintAddress(), info = await getMint(connection, mint);
  if (info.decimals !== 9 || info.freezeAuthority) throw new Error('Unexpected token configuration');
  if (info.supply === SUPPLY) return;
  if (info.supply !== 0n || !info.mintAuthority?.equals(owner())) throw new Error('Unexpected existing supply or mint authority');
  const ata = getAssociatedTokenAddressSync(mint, owner());
  await send('token:mint', new Transaction().add(createAssociatedTokenAccountIdempotentInstruction(owner(), ata, owner(), mint), createMintToCheckedInstruction(mint, ata, owner(), SUPPLY, 9)));
  await verifyToken(false);
}
export async function verifyToken(fixed = true) {
  const info = await getMint(connection, mintAddress());
  if (info.decimals !== 9 || info.freezeAuthority || (info.supply !== 0n && info.supply !== SUPPLY) || (fixed && info.supply !== SUPPLY)) throw new Error('Token invariant failed');
  if (info.mintAuthority && !info.mintAuthority.equals(owner())) throw new Error('Unexpected mint authority');
  return { mint: mintAddress().toBase58(), supply: info.supply.toString(), decimals: info.decimals, mintAuthority: info.mintAuthority?.toBase58() ?? null, freezeAuthority: null, fixedSupply: info.supply === SUPPLY && info.mintAuthority === null };
}
export async function revoke() {
  // Explicit authorization is required on BOTH networks; do not revoke during bootstrap.
  const { args } = await import('./runtime.js');
  if (!args.includes('--authorize-irreversible')) throw new Error('Review metadata and supply, then pass --authorize-irreversible');
  const info = await getMint(connection, mintAddress()); await verifyToken();
  if (!info.mintAuthority) return;
  await send('token:revoke-authorities', new Transaction().add(createSetAuthorityInstruction(mintAddress(), owner(), AuthorityType.MintTokens, null)));
}
export async function metadata() {
  const uri = process.env.METADATA_URI;
  if (!uri || !/^(https:\/\/|ipfs:\/\/|ar:\/\/)/.test(uri) || Buffer.byteLength(uri) > 200) throw new Error('Set a persistent METADATA_URI (<=200 bytes), with final logo and metadata');
  const gateway = uri.startsWith('ipfs://') ? uri.replace('ipfs://', 'https://ipfs.io/ipfs/') : uri.startsWith('ar://') ? uri.replace('ar://', 'https://arweave.net/') : uri;
  const response = await fetch(gateway, { signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw new Error('Metadata unavailable'); const data = await response.json() as {name:string;symbol:string;image:string;description:string};
  if (data.name !== 'Venezuela Unida' || data.symbol !== 'VUNIT' || !data.image || !data.description.includes('not affiliated')) throw new Error('Metadata identity or image invalid');
  const umi = createUmi(connection.rpcEndpoint).use(mplTokenMetadata());
  const signer = network === 'mainnet' ? createNoopSigner(publicKey(owner().toBase58())) : createSignerFromKeypair(umi, umi.eddsa.createKeypairFromSecretKey(key('wallet').secretKey)); umi.use(signerIdentity(signer));
  const mint = publicKey(mintAddress().toBase58());
  const pda = (await import('@metaplex-foundation/mpl-token-metadata')).findMetadataPda(umi, { mint });
  if (await connection.getAccountInfo(new PublicKey(pda[0]))) {
    const existing = await fetchMetadataFromSeeds(umi, { mint });
    if (existing.name !== data.name || existing.symbol !== data.symbol || existing.uri !== uri || existing.updateAuthority !== publicKey(owner().toBase58())) throw new Error('Existing metadata mismatch'); return;
  }
  const builder = createV1(umi, { mint, authority: signer, payer: signer, updateAuthority: signer, name: data.name, symbol: data.symbol, uri, sellerFeeBasisPoints: percentAmount(0), tokenStandard: TokenStandard.Fungible, isMutable: true });
  await send('token:metadata', new Transaction().add(...builder.getInstructions().map(toWeb3JsInstruction)));
  const s = state(); s.metadata = pda[0]; s.metadataUri = uri; save(s);
}
export async function balances() {
  const result: Record<string, unknown> = { network, founder: owner().toBase58(), solLamports: await connection.getBalance(owner()) };
  for (const [label, address] of Object.entries({ vunit: state().mint, usdc: (await import('./runtime.js')).config.usdcMint })) {
    if (!address) continue;
    const ata = getAssociatedTokenAddressSync(new PublicKey(address as string), owner());
    const info = await connection.getAccountInfo(ata);
    result[label] = info ? (await getAccount(connection, ata)).amount.toString() : '0';
  }
  return result;
}
