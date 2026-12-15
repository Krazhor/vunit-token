import{spawnSync}from'node:child_process';
import{readFileSync,writeFileSync}from'node:fs';
import{Connection,PublicKey}from'@solana/web3.js';
import{getMint,getAccount,getAssociatedTokenAddressSync}from'@solana/spl-token';
import{CpmmPoolInfoLayout}from'@raydium-io/raydium-sdk-v2';
import assert from'node:assert/strict';
const stateFile='deployments/localnet/deployment.json';
const before=JSON.parse(readFileSync(stateFile,'utf8'));
const commands=['token:create','token:mint',...(before.pool?['localnet:usdc:create','pool:create']:[])];
for(const command of commands){
 const r=spawnSync(process.execPath,['--import','tsx','scripts/cli.ts',command,'--network','localnet',...(command==='pool:create'?['--allow-local-mint-authority']:[])],{encoding:'utf8'});
 assert.equal(r.status,0,r.stderr);
}
const after=JSON.parse(readFileSync(stateFile,'utf8'));assert.equal(after.mint,before.mint);assert.deepEqual(after.transactions,before.transactions);
const rpc=new Connection('http://127.0.0.1:8899','confirmed');
assert.equal(await rpc.getGenesisHash(),JSON.parse(readFileSync('deployments/localnet/genesis.json')).genesisHash);
const mint=await getMint(rpc,new PublicKey(after.mint));
assert.equal(mint.decimals,9);assert.equal(mint.supply,10000000000000n);assert.equal(mint.freezeAuthority,null);
const ata=getAssociatedTokenAddressSync(new PublicKey(after.mint),new PublicKey(after.founder));
const founder=await getAccount(rpc,ata);assert.equal(founder.amount,after.pool?9000000000000n:10000000000000n);assert(founder.owner.equals(new PublicKey(after.founder)));
let pool;
if(after.pool){
 const account=await rpc.getAccountInfo(new PublicKey(after.pool));assert(account.owner.equals(new PublicKey('DRaycpLY18LhpbydsBWbVJtxpNv9oXPgjRSfpF2bWpYb')));
 const decoded=CpmmPoolInfoLayout.decode(account.data);
 assert(decoded.poolCreator.equals(new PublicKey(after.founder)));assert(decoded.mintLp.equals(new PublicKey(after.lpMint)));
 const vaultA=await getAccount(rpc,decoded.vaultA),vaultB=await getAccount(rpc,decoded.vaultB);
 assert.equal(vaultA.delegate,null);assert.equal(vaultB.delegate,null);
 const vunitIsA=decoded.mintA.equals(new PublicKey(after.mint));
 const x=vunitIsA?vaultA.amount:vaultB.amount,y=vunitIsA?vaultB.amount:vaultA.amount;
 assert.equal(x,1000000000000n);assert.equal(y,100000000n);
 assert.equal(y*10n**9n*10n,x*10n**6n,'Exact 0.10 marginal reserve ratio');
 const quoteMint=await getMint(rpc,new PublicKey(after.testUsdcMint));assert.equal(quoteMint.supply,100000000n);assert.equal(quoteMint.decimals,6);
 const lp=await getMint(rpc,decoded.mintLp);
 const lpAccountAddress=getAssociatedTokenAddressSync(decoded.mintLp,new PublicKey(after.founder));const lpAccount=await getAccount(rpc,lpAccountAddress);
 assert(lpAccount.owner.equals(new PublicKey(after.founder)));assert.equal(lpAccount.delegate,null);assert.equal(lpAccount.isFrozen,false);
 assert.equal(lpAccount.amount,lp.supply,'Founder holds every circulating LP token');
 assert.equal(BigInt(decoded.lpAmount.toString())-lp.supply,100n,'Exactly 100 raw LP units unavailable in protocol accounting');
 assert.equal(lpAccount.amount,9999999900n);
 const r=spawnSync(process.execPath,['--import','tsx','scripts/cli.ts','pool:status','--network','localnet'],{encoding:'utf8'});assert.equal(r.status,0,r.stderr);
 const status=JSON.parse(r.stdout);assert.equal(status.vunitReserve,x.toString());assert.equal(status.usdcReserve,y.toString());
 pool={...status,network:'localnet',observedAt:new Date().toISOString(),quoteMint:after.testUsdcMint,quoteSymbol:'MOCK-USDC',quoteDisclosure:after.quoteAssetDisclosure,founderVunitBaseUnits:founder.amount.toString(),founderLpAta:lpAccountAddress.toBase58(),lpOwner:lpAccount.owner.toBase58(),lpDelegate:null,lpFrozen:false,minimumLockedLpBaseUnits:'100',liquidityLocked:false,mintAuthorityRevoked:mint.mintAuthority===null,idempotencyVerified:true,initialReserveAssertionsPassed:true,liveData:false};
 writeFileSync('deployments/localnet/pool-verification.json',JSON.stringify(pool,null,2)+'\n');
}
const report={network:'localnet',observedAt:new Date().toISOString(),mint:after.mint,founder:after.founder,ata:ata.toBase58(),supplyBaseUnits:mint.supply.toString(),supplyTokens:'10000',founderBalanceBaseUnits:founder.amount.toString(),decimals:9,freezeAuthority:null,mintAuthority:mint.mintAuthority?.toBase58(),fixedSupply:mint.mintAuthority===null,idempotencyVerified:true,transactions:after.transactions,note:pool?'Local token and CPMM pool verified. Mock quote asset is not Circle USDC. Metadata and mint-authority revocation remain pending; no public deployment.':'Actual local validator transactions. Not a public devnet deployment. Metadata, revocation and pool remain pending.'};
writeFileSync('deployments/localnet/verification.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({token:report,pool},null,2));
