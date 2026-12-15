import { assertPoolMintPolicy } from './pool-policy.js';
import { PublicKey, Transaction } from '@solana/web3.js';
import { TOKEN_PROGRAM_ID, getMint, getAccount, getAssociatedTokenAddressSync } from '@solana/spl-token';
import { Raydium, DEVNET_PROGRAM_ID, CREATE_CPMM_POOL_PROGRAM, CREATE_CPMM_POOL_FEE_ACC, getCpmmPdaAmmConfigId, CpmmConfigInfoLayout, Percent, TxVersion } from '@raydium-io/raydium-sdk-v2';
import BN from 'bn.js';
import { connection, owner, state, save, send, mintAddress, network, config, option, assertNetwork, args } from './runtime.js';
import { INITIAL_VUNIT, INITIAL_USDC, units, quote } from './math.js';
import { verifyToken } from './token.js';
export const programId = network !== 'mainnet' ? DEVNET_PROGRAM_ID.CREATE_CPMM_POOL_PROGRAM : CREATE_CPMM_POOL_PROGRAM;
export const feeAccount = network !== 'mainnet' ? DEVNET_PROGRAM_ID.CREATE_CPMM_POOL_FEE_ACC : CREATE_CPMM_POOL_FEE_ACC;
export async function sdk() { return Raydium.load({ connection, owner: owner(), cluster: network === 'mainnet' ? 'mainnet' : 'devnet', disableLoadToken: true, disableFeatureCheck: true }); }
export async function poolConfig() {
  await assertNetwork();
  const program = await connection.getAccountInfo(programId); if (!program?.executable) throw new Error('CPMM program missing or not executable');
  const id = getCpmmPdaAmmConfigId(programId, config.feeConfigIndex).publicKey;
  const info = await connection.getAccountInfo(id); if (!info || !info.owner.equals(programId)) throw new Error('Invalid CPMM config account');
  return { id, decoded: CpmmConfigInfoLayout.decode(info.data) };
}
export async function createPool() {
  if (state().pool && await connection.getAccountInfo(new PublicKey(state().pool!))) { await poolStatus(); return; }
  const token = await verifyToken();
  assertPoolMintPolicy(network, token.fixedSupply, args.includes('--allow-local-mint-authority'));
  if (!config.usdcMint) throw new Error('Create the local mock quote asset first: npm run localnet:usdc:create -- --network localnet');
  const raydium = await sdk(), cfg = await poolConfig();
  const usdc = new PublicKey(config.usdcMint); const usdcInfo = await getMint(connection, usdc);
  if (usdcInfo.decimals !== 6) throw new Error('Unexpected USDC decimals');
  if (cfg.decoded.disableCreatePool) throw new Error('The selected fee config disables pool creation');
  const fee = { id: cfg.id.toBase58(), index: cfg.decoded.index,
    tradeFeeRate: Number(cfg.decoded.tradeFeeRate.toString()),
    protocolFeeRate: Number(cfg.decoded.protocolFeeRate.toString()),
    fundFeeRate: Number(cfg.decoded.fundFeeRate.toString()),
    creatorFeeRate: Number(cfg.decoded.creatorFeeRate.toString()),
    createPoolFee: cfg.decoded.createPoolFee.toString() };
  const built = await raydium.cpmm.createPool({ programId, poolFeeAccount: feeAccount,
    mintA: { address: mintAddress().toBase58(), decimals: 9, programId: TOKEN_PROGRAM_ID.toBase58() },
    mintB: { address: usdc.toBase58(), decimals: 6, programId: TOKEN_PROGRAM_ID.toBase58() },
    mintAAmount: new BN(INITIAL_VUNIT.toString()), mintBAmount: new BN(INITIAL_USDC.toString()), startTime: new BN(0), feeConfig: fee, associatedOnly: true, ownerInfo: { feePayer: owner(), useSOLBalance: false }, txVersion: TxVersion.LEGACY });
  const address = built.extInfo.address; const s = state();
  if (s.pool && s.pool !== address.poolId.toBase58()) throw new Error('Existing pool differs from deterministic pool');
  s.pool = address.poolId.toBase58(); s.lpMint = address.lpMint.toBase58(); save(s);
  if (await connection.getAccountInfo(address.poolId)) { await poolStatus(); return; }
  for (const [mint, minimum] of [[mintAddress(), INITIAL_VUNIT], [usdc, INITIAL_USDC]] as const) {
    const account = await getAccount(connection, getAssociatedTokenAddressSync(mint, owner())); if (account.amount < minimum) throw new Error(`Insufficient balance for ${mint.toBase58()}`);
  }
  await send('pool:create', built.transaction);
  const status = await poolStatus();
  if (status.vunitReserve !== INITIAL_VUNIT.toString() || status.usdcReserve !== INITIAL_USDC.toString()) throw new Error('Initial reserves differ; investigate before proceeding');
  const founder = await getAccount(connection, getAssociatedTokenAddressSync(mintAddress(), owner())); if (founder.amount !== 9_000_000_000_000n) throw new Error('Founder reserve mismatch');
}
export async function poolData() {
  await assertNetwork(); const s = state(); if (!s.pool) throw new Error('No deployed pool');
  const account = await connection.getAccountInfo(new PublicKey(s.pool)); if (!account || !account.owner.equals(programId)) throw new Error('Pool absent or wrong program');
  const raydium = await sdk(); const data = await raydium.cpmm.getPoolInfoFromRpc(s.pool);
  if (!data.rpcData.poolCreator.equals(owner())) throw new Error('Pool creator differs from the founder');
  const mints = [data.poolInfo.mintA.address, data.poolInfo.mintB.address];
  if (!mints.includes(mintAddress().toBase58()) || !mints.includes(config.usdcMint)) throw new Error('Pool pair mismatch');
  return { raydium, ...data };
}
export async function poolStatus() {
  const { rpcData, poolInfo } = await poolData(); const vunitIsA = poolInfo.mintA.address === mintAddress().toBase58();
  const x = BigInt((vunitIsA ? rpcData.baseReserve : rpcData.quoteReserve).toString());
  const y = BigInt((vunitIsA ? rpcData.quoteReserve : rpcData.baseReserve).toString());
  const lpMint = await getMint(connection, rpcData.mintLp); const ata = getAssociatedTokenAddressSync(rpcData.mintLp, owner());
  const lpBalance = await connection.getAccountInfo(ata) ? (await getAccount(connection, ata)).amount : 0n;
  // pool lpAmount includes the protocol's permanently unavailable minimum 100 units.
  const denominator = BigInt(rpcData.lpAmount.toString());
  const share = denominator ? Number(lpBalance * 1_000_000_000n / denominator) / 1_000_000_000 : 0;
  const price = x ? Number(y) / 1e6 / (Number(x) / 1e9) : null;
  return { pool: state().pool, vunitReserve: x.toString(), usdcReserve: y.toString(), marginalPriceUSDC: price, fdvUSDC: price === null ? null : price * 10000,
    nominalTVLUSDC: Number(y) / 1e6 * 2, lpMint: rpcData.mintLp.toBase58(), lpDecimals: lpMint.decimals, lpMintSupply: lpMint.supply.toString(), poolLpSupply: denominator.toString(), lpBalance: lpBalance.toString(), sharePercent: denominator ? Number(lpBalance * 100_000_000_000n / denominator) / 1_000_000_000 : 0,
    positionVunit: denominator ? (x * lpBalance / denominator).toString() : '0', positionUsdc: denominator ? (y * lpBalance / denominator).toString() : '0', nominalPositionUSDC: Number(y) / 1e6 * 2 * share,
    liquidityLock: 'No lock created by this project; inspect external custody changes separately',
    fees: { tradeRatePerMillion: rpcData.configInfo?.tradeFeeRate.toString(), protocolSharePerMillion: rpcData.configInfo?.protocolFeeRate.toString(), fundSharePerMillion: rpcData.configInfo?.fundFeeRate.toString(), protocolFeesA: rpcData.protocolFeesMintA.toString(), protocolFeesB: rpcData.protocolFeesMintB.toString(), fundFeesA: rpcData.fundFeesMintA.toString(), fundFeesB: rpcData.fundFeesMintB.toString(), lpAccrued: 'Embedded in reserves; not separable from price changes without complete deposit/withdrawal and swap history' }, transactions: state().transactions };
}
export async function addLiquidity() {
  const { raydium, poolInfo, poolKeys } = await poolData();
  const amount = option('vunit'); if (!amount) throw new Error('Pass --vunit decimal amount');
  const input = units(amount, 9); if (input <= 0n) throw new Error('Amount must be positive');
  const bps = Number(option('slippage-bps', '50')); if (!Number.isInteger(bps) || bps < 0 || bps > 500) throw new Error('Slippage must be 0..500 bps');
  const built = await raydium.cpmm.addLiquidity({ poolInfo, poolKeys, inputAmount: new BN(input.toString()), baseIn: poolInfo.mintA.address === mintAddress().toBase58(), slippage: new Percent(bps, 10000), txVersion: TxVersion.LEGACY });
  await send('pool:add-liquidity', built.transaction);
}
export async function prepareWithdrawal() {
  const { raydium, poolInfo, poolKeys } = await poolData();
  const raw = option('lp-base-units'); if (!raw || !/^\d+$/.test(raw) || BigInt(raw) <= 0n) throw new Error('Pass --lp-base-units');
  const built = await raydium.cpmm.withdrawLiquidity({ poolInfo, poolKeys, lpAmount: new BN(raw), slippage: new Percent(50, 10000), txVersion: TxVersion.LEGACY });
  built.transaction.feePayer = owner(); built.transaction.recentBlockhash = (await connection.getLatestBlockhash()).blockhash;
  return { unsignedTransaction: built.transaction.serialize({ requireAllSignatures: false, verifySignatures: false }).toString('base64'), network, consequence: 'Removes proportional reserves and reduces available public liquidity. Explicit authorization is required before signing.', broadcast: false };
}
export async function simulateSwap() {
  const { rpcData, poolInfo } = await poolData();
  const direction = option('direction', 'buy'); if (direction !== 'buy' && direction !== 'sell') throw new Error('Direction buy or sell');
  const amount = option('amount'); if (!amount) throw new Error('Pass --amount');
  const vunitIsA = poolInfo.mintA.address === mintAddress().toBase58();
  const x = BigInt((vunitIsA ? rpcData.baseReserve : rpcData.quoteReserve).toString()), y = BigInt((vunitIsA ? rpcData.quoteReserve : rpcData.baseReserve).toString());
  if (!rpcData.configInfo) throw new Error('Live fee config missing');
  if (rpcData.enableCreatorFee) throw new Error('Creator fees require the SDK full quoter; reference formula is disabled for this pool');
  return { kind: 'Mathematical quote only; does not execute a trade', direction, ...quote(units(amount, direction === 'buy' ? 6 : 9), direction === 'buy' ? y : x, direction === 'buy' ? x : y, BigInt(rpcData.configInfo.tradeFeeRate.toString()), BigInt(option('slippage-bps', '50')!)) };
}
