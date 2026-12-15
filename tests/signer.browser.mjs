import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {Keypair,SystemProgram,Transaction} from '@solana/web3.js';
const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE,args:['--no-sandbox']});
const owner=Keypair.generate().publicKey;
const transaction=new Transaction({feePayer:owner,recentBlockhash:Keypair.generate().publicKey.toBase58()}).add(SystemProgram.transfer({fromPubkey:owner,toPubkey:Keypair.generate().publicKey,lamports:1}));
const prepared={network:'mainnet',operation:'browser-test-fixture',founder:owner.toBase58(),createdAt:new Date().toISOString(),lastValidBlockHeight:100,genesisHash:'test-genesis',rpcUrl:'https://api.mainnet-beta.solana.com',transaction:transaction.serialize({requireAllSignatures:false,verifySignatures:false}).toString('base64'),consequences:'TEST FIXTURE ONLY. No real transaction.',instructions:[],estimatedFeeLamports:5000};
mkdirSync('docs/validation',{recursive:true});
try{
 const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8787');await page.waitForFunction(()=>document.getElementById('status').textContent.includes('No prepared transaction'));
 assert(await page.locator('#sign').isDisabled());
 for(const viewport of [{width:1280,height:900},{width:390,height:844}]){
 await page.setViewportSize(viewport);await page.screenshot({path:`docs/validation/signer-${viewport.width}.png`,fullPage:true});
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }
 await page.route('**/prepared',r=>r.fulfill({json:prepared}));
 await page.reload();await page.waitForFunction(()=>document.getElementById('status').textContent.includes('Connect Phantom to review'));
 await page.locator('#connect').click();await page.waitForFunction(()=>document.getElementById('status').textContent.includes('Phantom extension was not found'));
 assert(await page.locator('#sign').isDisabled());
 await page.addInitScript(({founder})=>{
  const handlers={};window.__sent=0;
  window.phantom={solana:{isPhantom:true,publicKey:{toBase58:()=>founder},connect:async()=>{},on:(name,fn)=>handlers[name]=fn,signAndSendTransaction:async()=>{window.__sent++;throw Error('Fixture blocked broadcasting');}}};
 },{founder:prepared.founder});
 await page.route('https://api.mainnet-beta.solana.com/',async r=>{
 const body=JSON.parse(r.request().postData());let result;
 if(body.method==='getGenesisHash')result='test-genesis';
 else if(body.method==='getBlockHeight')result=1;
 else if(body.method==='simulateTransaction')result={context:{slot:1},value:{err:null,logs:[],unitsConsumed:1000,accounts:null,returnData:null}};
 else if(body.method==='getFeeForMessage')result={context:{slot:1},value:5000};
 else throw Error('Unexpected browser RPC '+body.method);
 await r.fulfill({json:{jsonrpc:'2.0',id:body.id,result},headers:{'Access-Control-Allow-Origin':'*'}});
 });
 await page.reload();await page.waitForFunction(()=>document.getElementById('status').textContent.includes('Connect Phantom to review'));
 await page.locator('#connect').click();await page.waitForFunction(()=>document.getElementById('status').textContent.includes('Wallet connected'));
 assert(await page.locator('#sign').isDisabled());
 await page.locator('#simulate').click();await page.waitForFunction(()=>document.getElementById('status').textContent.includes('Simulation succeeded'));
 assert(await page.locator('#sign').isDisabled());assert.equal(await page.evaluate(()=>window.__sent),0);
 await page.locator('#approval').check();assert(!(await page.locator('#sign').isDisabled()));
 // Do not click the signing button: no real browser wallet or broadcast is authorized.
 await page.screenshot({path:'docs/validation/signer-reviewed-fixture.png',fullPage:true});
 assert.deepEqual(errors,[]);console.log('Browser checks passed: empty state, missing Phantom, disabled signing, mobile reflow, mocked simulation and explicit approval gate. No signing call made.');
}finally{await browser.close();}
