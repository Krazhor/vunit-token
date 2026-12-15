const $=id=>document.getElementById(id);
const selector=$('test-network');
const refresh=$('devnet-refresh');
const status=$('testing-status');
const RPC='https://api.devnet.solana.com';
const DEVNET_GENESIS='EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG';
let report;
let requestId=0;
const date=value=>new Intl.DateTimeFormat('es-AR',{dateStyle:'medium',timeStyle:'short'}).format(new Date(value));
function message(text,state='idle'){status.textContent=text;status.dataset.state=state;}
function exactAmount(raw,decimals){
 if(!/^\d+$/.test(String(raw))||!Number.isInteger(decimals)||decimals<0||decimals>18)throw Error('Importe recibido inválido.');
 const digits=String(raw).padStart(decimals+1,'0');
 const whole=decimals?digits.slice(0,-decimals):digits;
 const fraction=decimals?digits.slice(-decimals).replace(/0+$/,''):'';
 return BigInt(whole).toLocaleString('es-AR')+(fraction?','+fraction:'');
}
function showNetwork(){
 const local=selector.value==='localnet';
 $('localnet-panel').hidden=!local;$('devnet-panel').hidden=local;
 message(local?'Informe de una ejecución local anterior. No verifica disponibilidad actual del validador ni despliegue en Devnet.':'Devnet pública seleccionada. Pulsá «Consultar Devnet» para obtener datos actuales.');
}
selector.addEventListener('change',showNetwork);
async function rpc(method,params,signal){
 const id=++requestId;
 const response=await fetch(RPC,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id,method,params}),signal});
 if(response.status===429)throw Error('El RPC limitó las consultas. Esperá un momento antes de volver a intentar.');
 if(!response.ok)throw Error(`El RPC de Devnet respondió HTTP ${response.status}.`);
 const body=await response.json();
 if(body.id!==id)throw Error('La respuesta RPC no corresponde a esta consulta.');
 if(body.error)throw Error(`El RPC rechazó la consulta: ${body.error.message||'error desconocido'}`);
 return body.result;
}
refresh.addEventListener('click',async()=>{
 if(!report||refresh.disabled)return;
 selector.disabled=true;refresh.disabled=true;refresh.textContent='Consultando…';
 $('devnet-panel').setAttribute('aria-busy','true');
 $('devnet-balance').textContent='Consultando…';$('devnet-checked').textContent='Consulta en curso';
 $('devnet-supply').textContent=report.devnet.mint?'Consultando…':'No emitido';
 message('Comprobando la identidad de la red y el saldo de SOL de prueba…','loading');
 const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),12000);
 try{
  const genesis=await rpc('getGenesisHash',[],controller.signal);
  if(genesis!==DEVNET_GENESIS)throw Error('El RPC no corresponde a Devnet. Se rechazó la consulta.');
  const balance=await rpc('getBalance',[report.devnet.wallet,{commitment:'confirmed'}],controller.signal);
  if(!Number.isSafeInteger(balance?.value)||balance.value<0)throw Error('El RPC devolvió un saldo inválido.');
  let supplyText='No emitido';
  if(report.devnet.mint){
   const supply=await rpc('getTokenSupply',[report.devnet.mint,{commitment:'confirmed'}],controller.signal);
   if(supply?.value?.decimals!==9)throw Error('El mint no tiene los nueve decimales esperados.');
   supplyText=exactAmount(supply.value.amount,supply.value.decimals)+' VUNIT';
  }
  $('devnet-balance').textContent=exactAmount(balance.value,9)+' SOL de Devnet';
  $('devnet-supply').textContent=supplyText;
  $('devnet-checked').textContent=date(new Date().toISOString());
  message(balance.value===0?'Conexión a Devnet verificada. La wallet técnica no tiene SOL de prueba.':'Conexión a Devnet verificada. Saldo y estado consultados; esta acción no envía transacciones.','success');
 }catch(error){
  $('devnet-balance').textContent='No disponible';$('devnet-checked').textContent='La última consulta falló';
  if(report.devnet.mint)$('devnet-supply').textContent='No disponible';
  message(error.name==='AbortError'?'La consulta tardó demasiado. Podés volver a intentarlo.':error instanceof TypeError?'No se pudo conectar con el RPC de Devnet. Puede ser un bloqueo de red o CORS; podés usar el explorador.':error.message,'error');
 }finally{
  clearTimeout(timeout);selector.disabled=false;refresh.disabled=false;refresh.textContent='Consultar Devnet';$('devnet-panel').removeAttribute('aria-busy');
 }
});
async function load(){
 try{
  const response=await fetch('/network-status.json',{cache:'no-store'});
  if(!response.ok)throw Error('No se pudo cargar el informe de pruebas. Recargá la página para reintentar.');
  report=await response.json();
  if(report.devnet?.network!=='devnet'||!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(report.devnet.wallet))throw Error('El informe no contiene una wallet de Devnet válida.');
  if(report.devnet.mint&&!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(report.devnet.mint))throw Error('Dirección mint inválida en el informe.');
  $('devnet-wallet').textContent=report.devnet.wallet;
  $('devnet-mint').textContent=report.devnet.mint||'Despliegue pendiente';
  $('devnet-supply').textContent=report.devnet.mint?'Sin consultar':'No emitido';
  const explorer=$('devnet-explorer');explorer.href=`https://explorer.solana.com/address/${report.devnet.wallet}?cluster=devnet`;explorer.hidden=false;
  const local=report.localnet;
  if(local){
   if(local.network!=='localnet')throw Error('El informe local está etiquetado con una red incorrecta.');
   $('local-checked').textContent=date(local.observedAt);
   $('local-mint').textContent=local.mint;
   $('local-supply').textContent=exactAmount(local.supplyBaseUnits,local.decimals)+' VUNIT · solo Localnet';
   $('local-decimals').textContent=String(local.decimals);
   $('local-freeze').textContent=local.freezeAuthority===null?'Ausente':'Presente';
   $('local-authority').textContent=local.mintAuthority?'Presente · revocación pendiente':'Ausente';
   $('local-idempotency').textContent=local.idempotencyVerified?'Verificada en la prueba local':'No verificada';
   if(local.pool){
    const pool=local.pool;
    $('local-pool').hidden=false;
    $('local-pool-address').textContent=pool.address;
    $('local-pool-vunit').textContent=exactAmount(pool.vunitReserveBaseUnits,9)+' VUNIT';
    $('local-pool-quote').textContent=exactAmount(pool.quoteReserveBaseUnits,6)+' MOCK-USDC';
    $('local-pool-price').textContent=new Intl.NumberFormat('es-AR',{minimumFractionDigits:2,maximumFractionDigits:9}).format(pool.marginalPriceMockUsdc)+' MOCK-USDC por VUNIT';
    $('local-founder-balance').textContent=exactAmount(pool.founderVunitBaseUnits,9)+' VUNIT';
    $('local-pool-lp').textContent=exactAmount(pool.lpBalanceBaseUnits,pool.lpDecimals)+' LP · '+(pool.lpOwnershipVerified?'titularidad verificada':'titularidad sin verificar');
    const lpSupply=BigInt(pool.poolLpSupplyBaseUnits);
    if(lpSupply<=0n)throw Error('El informe contiene un suministro LP inválido.');
    const scaledShare=BigInt(pool.lpBalanceBaseUnits)*100000000000n/lpSupply;
    $('local-pool-share').textContent=exactAmount(scaledShare.toString(),9)+' %';
    $('local-pool-lock').textContent=pool.liquidityLocked?'Bloqueada según el informe':'Sin bloqueo configurado';
    $('local-pool-fee').textContent=exactAmount(pool.tradeFeePerMillion,4)+' % · incluye las porciones del protocolo y del fondo';
    $('local-pool-minimum').textContent=pool.minimumLockedLpBaseUnits+' unidades base de LP';
    if(pool.swapSimulation?.succeeded&&pool.swapSimulation.broadcast===false)$('local-swap-check').textContent='Venta simulada en el validador · no enviada';
   }
   for(const [operation,signature]of Object.entries(local.transactions)){
    const dt=document.createElement('dt'),dd=document.createElement('dd'),code=document.createElement('code');dt.textContent=operation;code.textContent=signature;dd.append(code);$('local-transactions').append(dt,dd);
   }
  }else{
   selector.querySelector('[value="localnet"]').disabled=true;
  }
  selector.disabled=false;refresh.disabled=false;showNetwork();
 }catch(error){message(error.message,'error');$('devnet-wallet').textContent='No disponible';}
}
load();
