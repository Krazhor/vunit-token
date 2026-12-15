import{mkdir,readFile,writeFile,copyFile,rm,stat}from'node:fs/promises';
import{resolve,dirname}from'node:path';
import{fileURLToPath}from'node:url';
const web=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const root=resolve(web,'..');
const dist=resolve(web,'dist');
// An explicit allowlist prevents keys, deployment artifacts, signer code and .env from shipping.
const files=['index.html','styles.css','app.js','testing.js','404.html','assets/mark.svg'];
await rm(dist,{recursive:true,force:true});await mkdir(resolve(dist,'assets'),{recursive:true});
for(const name of files)await copyFile(resolve(web,name),resolve(dist,name));
const config=JSON.parse(await readFile(resolve(root,'config/token.json'),'utf8'));
await writeFile(resolve(dist,'token.json'),JSON.stringify({project:config.tokenName,symbol:config.symbol,status:'planned-not-deployed',network:'devnet',mint:null,pool:null,totalSupply:config.totalSupply,decimals:config.decimals,baseSupply:config.baseSupply,founderAllocation:config.founderAllocation,liquidityAllocation:config.liquidityAllocation,initialLiquidityUSDC:config.initialLiquidityUSDC,initialPriceUSDC:config.initialPriceUSDC,liquidityLock:'not-configured',additionalMinting:'revocation-pending',airdropEnabled:false,containsLiveChainData:false},null,2)+'\n');

const devnetState=JSON.parse(await readFile(resolve(root,'deployments/devnet/deployment.json'),'utf8'));
const localReport=JSON.parse(await readFile(resolve(root,'deployments/localnet/verification.json'),'utf8'));
let verifiedDevnet=null;
try { verifiedDevnet=JSON.parse(await readFile(resolve(root,'deployments/devnet/verification.json'),'utf8')); } catch(error) { if(error.code!=='ENOENT')throw error; }
if(verifiedDevnet&&(verifiedDevnet.network!=='devnet'||verifiedDevnet.mint!==devnetState.mint||verifiedDevnet.supplyBaseUnits!=='10000000000000'||verifiedDevnet.decimals!==9||verifiedDevnet.transactions['token:mint']!==devnetState.transactions['token:mint']))throw Error('Public Devnet report does not match the recorded deployment');

if(devnetState.network!=='devnet'||localReport.network!=='localnet')throw Error('Refusing to publish a mislabeled network report');
// Publish a selected set of public observations, never raw deployment files or local keys.
let localPool=null, localSwaps=null;
try { localPool=JSON.parse(await readFile(resolve(root,'deployments/localnet/pool-verification.json'),'utf8')); } catch(error) { if(error.code!=='ENOENT') throw error; }
try { localSwaps=JSON.parse(await readFile(resolve(root,'deployments/localnet/swap-verification.json'),'utf8')); } catch(error) { if(error.code!=='ENOENT') throw error; }
if(localPool&&(localPool.network!=='localnet'||localPool.transactions['pool:create']!==localReport.transactions['pool:create']))throw Error('Local pool report is not tied to the verified local token deployment');
if(localSwaps&&(localSwaps.network!=='localnet'||localSwaps.broadcast!==false||localSwaps.pool!==localPool?.pool))throw Error('Local simulation report does not match the verified local pool');
const pool=localPool?{address:localPool.pool,observedAt:localPool.observedAt,quoteMint:localPool.quoteMint,quoteSymbol:'MOCK-USDC',quoteDisclosure:localPool.quoteDisclosure,vunitReserveBaseUnits:localPool.vunitReserve,quoteReserveBaseUnits:localPool.usdcReserve,marginalPriceMockUsdc:localPool.marginalPriceUSDC,founderVunitBaseUnits:localPool.founderVunitBaseUnits,lpMint:localPool.lpMint,lpDecimals:localPool.lpDecimals,lpBalanceBaseUnits:localPool.lpBalance,poolLpSupplyBaseUnits:localPool.poolLpSupply,minimumLockedLpBaseUnits:localPool.minimumLockedLpBaseUnits,liquidityLocked:localPool.liquidityLocked,tradeFeePerMillion:localPool.fees.tradeRatePerMillion,lpOwnershipVerified:localPool.lpOwner===localReport.founder&&localPool.lpDelegate===null&&localPool.lpFrozen===false,swapSimulation:localSwaps?{succeeded:localSwaps.runtimeSellSimulation.succeeded,broadcast:false,observedAt:localSwaps.observedAt}:null}:null;
const publicReport={schemaVersion:2,
 devnet:{network:'devnet',wallet:devnetState.founder,mint:verifiedDevnet?.mint??null,pool:null,status:verifiedDevnet?'token-created-pool-pending':'deployment-pending',verifiedAt:verifiedDevnet?.observedAt??null,mintAuthority:verifiedDevnet?.mintAuthority??null,freezeAuthority:verifiedDevnet?.freezeAuthority??null,metadataVerified:verifiedDevnet?.metadataVerified??false,liveData:false},
 localnet:{pool,network:'localnet',observedAt:localReport.observedAt,mint:localReport.mint,supplyBaseUnits:localReport.supplyBaseUnits,decimals:localReport.decimals,freezeAuthority:localReport.freezeAuthority,mintAuthority:localReport.mintAuthority,idempotencyVerified:localReport.idempotencyVerified,transactions:{'wallet:fund':localReport.transactions['wallet:fund'],'token:create':localReport.transactions['token:create'],'token:mint':localReport.transactions['token:mint'],...(pool?{'localnet:usdc:create':localReport.transactions['localnet:usdc:create'],'pool:create':localReport.transactions['pool:create']}:{})},liveData:false},
 disclosure:'Localnet is an archived local-validator observation, not a public Devnet or Mainnet deployment. Devnet balance is fetched only on explicit request.'};
await writeFile(resolve(dist,'network-status.json'),JSON.stringify(publicReport,null,2)+'\n');

if(verifiedDevnet){
 const token=JSON.parse(await readFile(resolve(dist,'token.json'),'utf8'));
 Object.assign(token,{status:'token-created-pool-pending',mint:verifiedDevnet.mint,verifiedAt:verifiedDevnet.observedAt});
 await writeFile(resolve(dist,'token.json'),JSON.stringify(token,null,2)+'\n');
 let html=await readFile(resolve(dist,'index.html'),'utf8');
 html=html.replace('En preparación · Devnet','En pruebas · Devnet')
 .replace('Esta es la configuración prevista.<br>La emisión todavía no se ejecutó.','10.000 tokens emitidos en Devnet.<br>Precio y liquidez siguen siendo previstos.')
 .replace('VUNIT está en preparación. Hay una emisión de prueba en Localnet; todavía no hay un mint ni un pool verificados en la Devnet pública o en Mainnet.','El mint y los 10.000 tokens ya están verificados en Devnet. Los metadatos y el pool público siguen pendientes. Localnet conserva un pool de ensayo independiente.')
 .replace('Devnet · despliegue pendiente','Devnet · mint verificado')
 .replace('<span>Dirección mint</span><strong>Todavía no creada</strong>','<span>Dirección mint · Devnet</span><strong class="public-mint"><a href="https://explorer.solana.com/address/'+verifiedDevnet.mint+'?cluster=devnet" target="_blank" rel="noopener noreferrer">'+verifiedDevnet.mint+'</a></strong>')
 .replace('El token todavía no se desplegó en Devnet. Podés consultar el saldo de SOL de prueba de la wallet técnica y verificar la conexión a esta red.','El mint y la emisión ya existen en Devnet. Podés consultar el saldo de SOL de prueba y el suministro actual del token. El pool público y los metadatos siguen pendientes.')
 .replace('No. Este proyecto todavía no tiene un mint ni un pool verificados en redes públicas. La emisión de Localnet es una prueba local sin valor financiero. Esta página no ofrece una venta.','No. El mint ya existe en Devnet, pero no hay un pool público ni un lanzamiento en Mainnet. Los tokens de prueba no tienen valor financiero. Esta página no ofrece una venta.')
 .replace('Prevista sin autoridad de congelación','Sin autoridad de congelación en Devnet');
 await writeFile(resolve(dist,'index.html'),html);
}


const shipped=[...files,'token.json','network-status.json'];
let bytes=0;for(const name of shipped)bytes+=(await stat(resolve(dist,name))).size;
if(bytes>100_000)throw Error('Static artifact exceeds the 100 kB safety budget');
const report={files:shipped,totalBytes:bytes,budgetBytes:100000,backend:false,externalRequests:'Devnet RPC read-only, on explicit click',walletSigning:false,accountPlanVerified:false,published:false};
await mkdir(resolve(web,'artifacts'),{recursive:true});await writeFile(resolve(web,'artifacts/build-report.json'),JSON.stringify(report,null,2)+'\n');
console.log(`Built ${shipped.length} public files (${bytes} bytes). No AWS resources created.`);
