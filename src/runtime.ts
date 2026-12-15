import 'dotenv/config';
import { readFileSync, writeFileSync, mkdirSync, existsSync, chmodSync } from 'node:fs';
import { resolve } from 'node:path';
import { Connection, Keypair, PublicKey, Transaction, VersionedTransaction, Signer } from '@solana/web3.js';
export const root = resolve(import.meta.dirname, '..');
export const args = process.argv.slice(2);
export function option(name: string, fallback?: string): string | undefined {
  const i = args.indexOf(`--${name}`); return i < 0 ? fallback : args[i + 1];
}
export type Network = 'devnet' | 'mainnet' | 'localnet';
export function networkName(value = option('network', 'devnet')): Network {
  if (value !== 'devnet' && value !== 'mainnet' && value !== 'localnet') throw new Error('Network must be devnet, mainnet or localnet'); return value;
}
export const network = networkName();
export const config = JSON.parse(readFileSync(resolve(root, `config/${network}.json`), 'utf8'));
export const rpcUrl = process.env[`${network.toUpperCase()}_RPC_URL`] || (network === 'localnet' ? 'http://127.0.0.1:8899' : `https://api.${network === 'mainnet' ? 'mainnet-beta' : 'devnet'}.solana.com`);
if (network === 'localnet' && !['127.0.0.1', 'localhost', '[::1]'].includes(new URL(rpcUrl).hostname)) throw new Error('Localnet RPC must use a loopback address');
export const connection = new Connection(rpcUrl, { commitment: 'confirmed', confirmTransactionInitialTimeout: 60000 });
export const stateFile = resolve(root, `deployments/${network}/deployment.json`);
export type State = { network: string; founder?: string; mint?: string; pool?: string; lpMint?: string; metadata?: string; transactions: Record<string, string>; pending?: { operation: string; signature: string; lastValidBlockHeight?: number }; [key: string]: unknown };
mkdirSync(resolve(root, `deployments/${network}`), { recursive: true });
if (network === 'localnet' && existsSync(stateFile)) config.usdcMint = JSON.parse(readFileSync(stateFile, 'utf8')).testUsdcMint ?? null;
export function state(): State { return existsSync(stateFile) ? JSON.parse(readFileSync(stateFile, 'utf8')) : { network, transactions: {} }; }
export function save(s: State) { if (s.network !== network) throw new Error('Deployment network mismatch'); writeFileSync(stateFile, JSON.stringify(s, null, 2) + '\n'); }
export function key(name: string): Keypair {
  if (network === 'mainnet' && name !== 'mint') throw new Error('Production wallet keys are forbidden; Phantom holds the founder key');
  const dir = resolve(root, `.secrets/${network}`); mkdirSync(dir, { recursive: true, mode: 0o700 }); chmodSync(dir, 0o700);
  const file = resolve(dir, `${name}.json`);
  if (!existsSync(file)) writeFileSync(file, JSON.stringify(Array.from(Keypair.generate().secretKey)), { mode: 0o600, flag: 'wx' });
  chmodSync(file, 0o600); return Keypair.fromSecretKey(Uint8Array.from(JSON.parse(readFileSync(file, 'utf8'))));
}
export function owner(): PublicKey {
  if (network !== 'mainnet') return key('wallet').publicKey;
  if (!process.env.PHANTOM_PUBLIC_KEY) throw new Error('Set PHANTOM_PUBLIC_KEY to your public production address');
  return new PublicKey(process.env.PHANTOM_PUBLIC_KEY);
}
export async function assertNetwork() {
  const hash = await connection.getGenesisHash();
  let expected = network === 'devnet' ? 'EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG' : '5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d';
  if (network === 'localnet') {
    const pin = resolve(root, 'deployments/localnet/genesis.json');
    if (!existsSync(pin)) throw new Error('Run npm run localnet:pin after starting the local validator');
    expected = JSON.parse(readFileSync(pin, 'utf8')).genesisHash;
    if (['EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG','5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d'].includes(hash)) throw new Error('Localnet must not be a public network');
  }
  if (hash !== expected) throw new Error('RPC genesis does not match selected network');
  const s = state(); if (s.founder && s.founder !== owner().toBase58()) throw new Error('Founder mismatch');
}
export async function send(operation: string, tx: Transaction | VersionedTransaction, extra: Signer[] = []) {
  await assertNetwork();
  if (network === 'mainnet') { await prepareMainnet(operation, tx, extra); return ''; }
  const s = state();
  if (s.pending) throw new Error(`Unresolved transaction ${s.pending.signature}; reconcile before retry`);
  const latest = await connection.getLatestBlockhash();
  if (!(tx instanceof Transaction)) throw new Error('Project sends only legacy transactions with a fresh blockhash');
  if (tx instanceof Transaction) { tx.feePayer = owner(); tx.recentBlockhash = latest.blockhash; tx.partialSign(key('wallet'), ...extra); }

  const versioned = tx instanceof VersionedTransaction ? tx : new VersionedTransaction(tx.compileMessage());
  if (tx instanceof Transaction) versioned.signatures = tx.signatures.map(s => s.signature!);
  const sim = await connection.simulateTransaction(versioned, { sigVerify: true });
  if (sim.value.err) throw new Error(`Simulation failed: ${JSON.stringify(sim.value.err)} ${sim.value.logs?.join('\n')}`);
  const fee = await connection.getFeeForMessage(versioned.message);
  console.log(JSON.stringify({ operation, network, estimatedFeeLamports: fee.value, computeUnits: sim.value.unitsConsumed }));
  const raw = tx.serialize();
  const bs58 = (await import('bs58')).default;
  const signature = bs58.encode(versioned.signatures[0]);
  s.pending = { operation, signature, lastValidBlockHeight: latest.lastValidBlockHeight }; save(s);
  await connection.sendRawTransaction(raw, { skipPreflight: false, maxRetries: 3 });
  const confirmation = await connection.confirmTransaction(signature, 'confirmed');
  if (confirmation.value.err) throw new Error(`Transaction failed: ${JSON.stringify(confirmation.value.err)}`);
  const updated = state(); delete updated.pending; updated.transactions[operation] = signature; save(updated);
  return signature;
}
export function print(value: unknown) { console.log(JSON.stringify(value, (_, v) => typeof v === 'bigint' ? v.toString() : v, 2)); }
export function mintAddress() { const s = state(); if (!s.mint) throw new Error('Create token first'); return new PublicKey(s.mint); }

export async function prepareMainnet(operation: string, tx: Transaction | VersionedTransaction, extra: Signer[]) {
  if (!args.includes('--prepare') || !args.includes('--confirm-mainnet')) throw new Error('Mainnet requires --prepare --confirm-mainnet; no CLI broadcasting');
  if (!(tx instanceof Transaction)) throw new Error('Only reviewed legacy transactions are supported for production preparation');
  const latest = await connection.getLatestBlockhash(); tx.feePayer = owner(); tx.recentBlockhash = latest.blockhash;
  if (extra.length) tx.partialSign(...extra);
  const versioned = new VersionedTransaction(tx.compileMessage());
  versioned.signatures = tx.signatures.map(s => s.signature || new Uint8Array(64));
  const simulation = await connection.simulateTransaction(versioned, { sigVerify: false });
  const fee = await connection.getFeeForMessage(versioned.message);
  const prepared = { operation, network, founder: owner().toBase58(), createdAt: new Date().toISOString(), lastValidBlockHeight: latest.lastValidBlockHeight,
    rpcUrl: connection.rpcEndpoint, genesisHash: await connection.getGenesisHash(), estimatedFeeLamports: fee.value,
    simulation: { error: simulation.value.err, logs: simulation.value.logs, unitsConsumed: simulation.value.unitsConsumed },
    transaction: tx.serialize({requireAllSignatures:false,verifySignatures:false}).toString('base64'),
    consequences: operation === 'token:revoke-authorities' ? 'Permanently removes all future minting capability. Cannot be undone.' : operation === 'pool:create' ? 'Deposits 1000 VUNIT and 100 USDC, pays SOL costs, and issues founder LP tokens. Liquidity remains withdrawable.' : operation === 'token:mint' ? 'Issues exactly 10000 VUNIT to the Phantom founder associated token account.' : operation,
    instructions: tx.instructions.map(i => ({programId:i.programId.toBase58(),dataHex:i.data.toString('hex'),accounts:i.keys.map(k=>({address:k.pubkey.toBase58(),signer:k.isSigner,writable:k.isWritable}))})) };
  writeFileSync(resolve(root,'deployments/mainnet/prepared.json'), JSON.stringify(prepared,null,2));
  throw new PreparedTransaction('Prepared for Phantom; no mainnet transaction was sent. Re-prepare if the blockhash expires.');
}
export class PreparedTransaction extends Error {}
