import { MINT_SIZE, ACCOUNT_SIZE } from '@solana/spl-token';
import { CpmmPoolInfoLayout } from '@raydium-io/raydium-sdk-v2';
import {Keypair,Transaction,SystemProgram} from '@solana/web3.js';
import { connection, network, option } from './runtime.js';
import { poolConfig } from './pool.js';
export async function costs() {
  const cfg = await poolConfig();
  const [mint,ata,metadata,poolState,observation] = await Promise.all([MINT_SIZE,ACCOUNT_SIZE,679,CpmmPoolInfoLayout.span,4075].map(size=>connection.getMinimumBalanceForRentExemption(size)));
  const creation = Number(cfg.decoded.createPoolFee.toString());
  const payer=Keypair.generate().publicKey;
  const latest=await connection.getLatestBlockhash();
  const message=new Transaction({feePayer:payer,recentBlockhash:latest.blockhash}).add(SystemProgram.transfer({fromPubkey:payer,toPubkey:cfg.id,lamports:0})).compileMessage();
  const baseFee=(await connection.getFeeForMessage(message)).value;if(baseFee===null)throw new Error('Network fee quote unavailable');
  // Six expected signatures: mint creation has two; mint, metadata, revoke, pool have one each.
  const networkFee=baseFee*6;
  const known = mint + ata + metadata + creation + poolState + observation + mint + ata*3 + networkFee;
  const price = option('sol-usd', process.env.SOL_USD);
  const usd = price ? Number(price) : null;
  if (usd !== null && (!Number.isFinite(usd) || usd <= 0)) throw new Error('SOL/USD must be positive');
  return { network, observedAt: new Date().toISOString(), source: 'Live RPC rent, base signature fee and Raydium fee config; account sizes from pinned SDK and official CPMM source', feeConfig: cfg.id.toBase58(),
    lamports: { tokenMint: mint, founderVunitAta: ata, metadataMaximumAccountRentEstimate: metadata, raydiumPoolCreation: creation, poolState, observation4075Bytes:observation, lpMint:mint, poolVaults:ata*2, founderLpAta:ata, estimatedBaseNetworkFees:networkFee, optionalFounderUsdcAta:ata },
    accountSizes:{mint:MINT_SIZE,tokenAccount:ACCOUNT_SIZE,metadata:679,pool:CpmmPoolInfoLayout.span,observation:4075},
    knownSubtotalSOL: known / 1e9, additionalCosts: ['Final transaction simulation must confirm actual account allocation and network/priority fees', 'Persistent metadata/image storage provider quote pending final assets', 'No LP lock selected or authorized; lock cost excluded', 'Optional founder USDC ATA is excluded if it already exists'],
    liquidityUSDC: 100, solUsd: usd, knownSubtotalUSD: usd === null ? null : known / 1e9 * usd,
    knownSubtotalIncludingLiquidityUSD: usd === null ? null : 100 + known / 1e9 * usd,
    finalTotal: null, complete: false, note: '100 USDC alone is insufficient. Unknown costs are not zero. Refresh after final metadata and pool transaction simulation.' };
}
