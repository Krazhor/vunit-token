import { createLocalQuoteAsset } from '../src/localnet.js';
import {mkdirSync,rmdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {root} from '../src/runtime.js';
import {recordTransaction,reconcile} from '../src/records.js';
import { execFileSync } from 'node:child_process';
import { connection, network, owner, state, save, option, print, args, assertNetwork, PreparedTransaction } from '../src/runtime.js';
import { createToken, mintSupply, metadata, revoke, verifyToken, balances } from '../src/token.js';
import { createPool, poolStatus, addLiquidity, simulateSwap, prepareWithdrawal } from '../src/pool.js';
import { costs } from '../src/costs.js';
const command = args[0];
async function main() {
 if (network === 'mainnet' && ['token:create','token:mint','token:metadata','token:revoke-authorities','pool:create','pool:add-liquidity','wallet:fund'].includes(command) && (!args.includes('--prepare') || !args.includes('--confirm-mainnet') || command === 'wallet:fund')) throw new Error('Mainnet CLI writes are disabled; production requires Phantom approval. Preparation requires --prepare --confirm-mainnet. No founder secret key may be used.');
 switch(command) {
 case 'localnet:usdc:create': print(await createLocalQuoteAsset()); break;
 case 'transaction:record': print(await recordTransaction()); break;
 case 'transaction:reconcile': print(await reconcile()); break;
 case 'check:environment': {
  const tools = ['node','npm','git','rustc','cargo','solana','spl-token','cc','pkg-config'];
  const result = Object.fromEntries(tools.map(t => { try { return [t, execFileSync(t, ['--version'], {encoding:'utf8',stdio:['ignore','pipe','ignore']}).split('\n')[0]]; } catch { return [t,'missing from PATH']; } }));
  print({network,tools:result,os:execFileSync('uname',['-a'],{encoding:'utf8'}).trim(),disk:execFileSync('df',['-h','.'],{encoding:'utf8'})}); break;
 }
 case 'wallet:create': { if(network === 'mainnet') throw new Error('Production uses Phantom'); const s = state(); s.founder = owner().toBase58(); save(s); print({network,publicKey:s.founder}); break; }
 case 'wallet:fund': { await assertNetwork(); const balance = await connection.getBalance(owner()); if(balance >= 1e9) {print({balanceLamports:balance,skipped:true});break;} const sig = await connection.requestAirdrop(owner(), 2e9); await connection.confirmTransaction(sig,'confirmed'); const s=state();s.transactions['wallet:fund']=sig;save(s);print({signature:sig});break; }
 case 'token:create': await createToken(); break;
 case 'token:mint': await mintSupply(); break;
 case 'token:metadata': await metadata(); break;
 case 'token:revoke-authorities': await revoke(); break;
 case 'token:verify': print(await verifyToken()); break;
 case 'pool:create': await createPool(); break;
 case 'pool:add-liquidity': await addLiquidity(); break;
 case 'pool:withdraw-prepare': print(await prepareWithdrawal()); break;
 case 'pool:status': case 'pool:price': case 'pool:fees': case 'pool:position': print(await poolStatus()); break;
 case 'swap:simulate': print(await simulateSwap()); break;
 case 'balances': print(await balances()); break;
 case 'costs': case 'pool:estimate': print(await costs()); break;
 case 'dashboard': print({token:await verifyToken(),balances:await balances(),pool:state().pool?await poolStatus():null,transactions:state().transactions});break;
 default: throw new Error(`Unknown command: ${command}`);
 }
}
async function lockedMain(){
 const lock=resolve(root,`deployments/${network}/.operation-lock`);
 try{mkdirSync(lock);}catch{throw new Error('Another command holds the deployment lock. If a process crashed, reconcile pending transactions before removing .operation-lock.');}
 try{await main();}finally{rmdirSync(lock);}
}
lockedMain().catch(error => { if (error instanceof PreparedTransaction) { console.log(error.message); return; } console.error(error instanceof Error ? error.message : 'Operation failed'); process.exitCode=1; });
