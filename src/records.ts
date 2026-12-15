import {Transaction} from '@solana/web3.js';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {connection,network,state,save,root,option,assertNetwork} from './runtime.js';
export async function recordTransaction(){
 await assertNetwork();
 const signature=option('signature');if(!signature||!/^[1-9A-HJ-NP-Za-km-z]{80,90}$/.test(signature))throw new Error('Pass a valid --signature');
 const preparation=JSON.parse(readFileSync(resolve(root,`deployments/${network}/prepared.json`),'utf8'));
 const tx=await connection.getTransaction(signature,{commitment:'confirmed',maxSupportedTransactionVersion:0});
 if(!tx)throw new Error('Transaction not found at confirmed commitment; retry later');
 if(!tx.meta||tx.meta.err)throw new Error('Transaction failed on chain');
 const expected=Transaction.from(Buffer.from(preparation.transaction,'base64')).compileMessage().serialize();
 if(!Buffer.from(tx.transaction.message.serialize()).equals(expected))throw new Error('On-chain message does not match the exact reviewed preparation');
 const s=state();s.transactions[preparation.operation]=signature;save(s);
 return {signature,operation:preparation.operation,verified:true};
}
export async function reconcile(){
 const s=state();if(!s.pending)return {pending:false};
 const pending=s.pending;
 const status=(await connection.getSignatureStatuses([pending.signature],{searchTransactionHistory:true})).value[0];
 if(status?.err){delete s.pending;save(s);return {failed:status.err,signature:pending.signature};}
 if(status?.confirmationStatus==='confirmed'||status?.confirmationStatus==='finalized'){
  s.transactions[pending.operation]=pending.signature;delete s.pending;save(s);return {confirmed:true,signature:pending.signature};
 }
 if(!status&&pending.lastValidBlockHeight&&await connection.getBlockHeight('finalized')>pending.lastValidBlockHeight){
  delete s.pending;save(s);return {expired:true,signature:pending.signature,note:'Check chain state before rerunning the idempotent operation'};
 }
 throw new Error('Transaction still unresolved; do not resend with a new blockhash');
}
