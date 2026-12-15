/* global solanaWeb3 */
const $=id=>document.getElementById(id);
let prepared, transaction, provider, connection, simulated=false, busy=false;
const status=message=>{$('status').textContent=message;};
function controls(){ $('simulate').disabled=!provider||!prepared||busy; $('approval').disabled=!simulated||busy; $('sign').disabled=!simulated||!$('approval').checked||busy; }
async function action(fn){if(busy)return;busy=true;controls();try{await fn();}catch(error){simulated=false;$('approval').checked=false;status(error.message);}finally{busy=false;controls();}}
async function verify(){
 if(!provider?.publicKey||provider.publicKey.toBase58()!==prepared.founder)throw Error('Connected wallet differs from the configured founder. Connect the correct Phantom account.');
 if(await connection.getGenesisHash()!==prepared.genesisHash)throw Error('RPC network differs from the prepared network.');
 if(await connection.getBlockHeight('confirmed')>prepared.lastValidBlockHeight)throw Error('Transaction expired. Re-prepare it in the CLI and reload this page.');
}
$('connect').onclick=()=>action(async()=>{
 provider=window.phantom?.solana;if(!provider?.isPhantom)throw Error('Phantom extension was not found. Install Phantom and reload.');
 await provider.connect();$('wallet').textContent=provider.publicKey.toBase58(); await verify();status('Wallet connected. Inspect the transaction and simulate it.');
 provider.on('accountChanged',()=>{simulated=false;$('approval').checked=false;controls();status('Wallet changed. Reconnect and simulate again.');});
 provider.on('disconnect',()=>{provider=null;simulated=false;controls();status('Wallet disconnected.');});
});
$('simulate').onclick=()=>action(async()=>{
 await verify();const result=await connection.simulateTransaction(new solanaWeb3.VersionedTransaction(transaction.compileMessage()),{sigVerify:false});
 if(result.value.err)throw Error('Simulation failed: '+JSON.stringify(result.value.err)+' '+(result.value.logs||[]).join('\n'));
 const fee=await connection.getFeeForMessage(transaction.compileMessage());if(fee.value===null)throw Error('Fee unavailable; re-prepare the transaction.');
 simulated=true;status('Simulation succeeded. Network fee: '+fee.value+' lamports. Rent, liquidity deposits and the Raydium creation fee are additional transaction consequences.');
});
$('approval').onchange=controls;
$('sign').onclick=()=>action(async()=>{
 await verify();if(!simulated||!$('approval').checked)throw Error('Simulation and explicit authorization are required.');
 const result=await connection.simulateTransaction(new solanaWeb3.VersionedTransaction(transaction.compileMessage()),{sigVerify:false});
 if(result.value.err)throw Error('Final simulation failed: '+JSON.stringify(result.value.err));
 const response=await provider.signAndSendTransaction(transaction);
 // Display signature immediately: a timeout must never hide a potentially submitted transaction.
 status('Submitted: '+response.signature+'. Waiting for confirmation. Record this signature before retrying.');
 $('instructions').textContent+='\nSubmitted signature: '+response.signature;
 const confirmed=await connection.confirmTransaction(response.signature,'confirmed');
 if(confirmed.value.err)throw Error('On-chain failure '+response.signature+': '+JSON.stringify(confirmed.value.err));
 simulated=false;$('approval').checked=false;status('Confirmed: '+response.signature+'. Import this signature into the deployment record.');
});
action(async()=>{
 const response=await fetch('/prepared');if(!response.ok)throw Error('No prepared transaction. Run the CLI with --network mainnet --prepare --confirm-mainnet, then reload.');
 prepared=await response.json();if(prepared.network!=='mainnet')throw Error('This review page accepts Mainnet preparations only.');
 transaction=solanaWeb3.Transaction.from(Uint8Array.from(atob(prepared.transaction),c=>c.charCodeAt(0)));
 if(transaction.feePayer.toBase58()!==prepared.founder)throw Error('Fee payer mismatch.');
 connection=new solanaWeb3.Connection(prepared.rpcUrl,'confirmed');
 for(const [label,value]of Object.entries({Network:prepared.network,Operation:prepared.operation,Founder:prepared.founder,'Prepared at':prepared.createdAt,'Estimated network fee (lamports)':prepared.estimatedFeeLamports,Consequences:prepared.consequences})){
 const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=label;dd.textContent=String(value);$('summary').append(dt,dd);
 }
 $('instructions').textContent=JSON.stringify(prepared.instructions,null,2);status('Connect Phantom to review and simulate. No transaction has been sent by this page.');
});
