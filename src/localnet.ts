import { SystemProgram, Transaction } from '@solana/web3.js';
import { MINT_SIZE, TOKEN_PROGRAM_ID, getMint, getAccount, getAssociatedTokenAddressSync, createInitializeMintInstruction, createAssociatedTokenAccountIdempotentInstruction, createMintToCheckedInstruction } from '@solana/spl-token';
import { network, assertNetwork, key, owner, connection, state, save, config, send } from './runtime.js';
const MOCK_SUPPLY = 100_000_000n;
export async function createLocalQuoteAsset() {
  if (network !== 'localnet') throw new Error('Mock USDC is restricted to localnet; it is never Circle-issued USDC');
  await assertNetwork();
  const mint = key('mock-usdc'); const s = state();
  if (s.testUsdcMint && s.testUsdcMint !== mint.publicKey.toBase58()) throw new Error('Local mock quote mint differs from the recorded key');
  s.testUsdcMint = mint.publicKey.toBase58();
  s.quoteAssetDisclosure = 'MOCK-USDC: local test asset, not issued by Circle, no monetary value';
  save(s); config.usdcMint = s.testUsdcMint;
  if (await connection.getAccountInfo(mint.publicKey)) {
    const info = await getMint(connection, mint.publicKey);
    if (info.decimals !== 6 || info.supply !== MOCK_SUPPLY || info.freezeAuthority || !info.mintAuthority?.equals(owner())) throw new Error('Local mock quote mint invariant failed');
    const ata = await getAccount(connection, getAssociatedTokenAddressSync(mint.publicKey, owner()));
    if (!ata.owner.equals(owner())) throw new Error('Local mock token account owner mismatch');
    return { mint: mint.publicKey.toBase58(), skipped: true, disclosure: s.quoteAssetDisclosure };
  }
  const ata = getAssociatedTokenAddressSync(mint.publicKey, owner());
  const transaction = new Transaction().add(
    SystemProgram.createAccount({ fromPubkey: owner(), newAccountPubkey: mint.publicKey, lamports: await connection.getMinimumBalanceForRentExemption(MINT_SIZE), space: MINT_SIZE, programId: TOKEN_PROGRAM_ID }),
    createInitializeMintInstruction(mint.publicKey, 6, owner(), null),
    createAssociatedTokenAccountIdempotentInstruction(owner(), ata, owner(), mint.publicKey),
    createMintToCheckedInstruction(mint.publicKey, ata, owner(), MOCK_SUPPLY, 6),
  );
  const signature = await send('localnet:usdc:create', transaction, [mint]);
  return { mint: mint.publicKey.toBase58(), supplyBaseUnits: MOCK_SUPPLY.toString(), signature, disclosure: s.quoteAssetDisclosure };
}
