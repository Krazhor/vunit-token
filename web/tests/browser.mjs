import{chromium}from'playwright';
import{spawn}from'node:child_process';
import{once}from'node:events';
import{mkdir,readFile}from'node:fs/promises';
import{fileURLToPath}from'node:url';
import{dirname,resolve}from'node:path';
import assert from'node:assert/strict';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..');
const server=spawn(process.execPath,['web/scripts/preview.mjs'],{cwd:root,env:{...process.env,VUNIT_WEB_PORT:'8791'},stdio:['ignore','pipe','pipe']});
await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw Error('Preview failed to start');})]);
let browser;
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:1440,height:1000}});
 const errors=[],external=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:8791/'))external.push(r.url());});
 const response=await page.goto('http://127.0.0.1:8791/');assert.equal(response.status(),200);
 assert.match(await page.title(),/Venezuela Unida/);
 assert.equal(await page.locator('h1').count(),1);
 await page.waitForFunction(()=>!document.querySelector('#devnet-refresh').disabled);
 assert(await page.locator('#devnet-mint').isVisible());
 await page.keyboard.press('Tab');assert.equal(await page.locator('.skip').evaluate(el=>el===document.activeElement),true);
 await page.locator('#amount').fill('9000');await page.locator('#calculator button').click();assert.equal(await page.locator('#result').textContent(),'90,00 USDC');
 assert.match(await page.locator('#impact').textContent(),/900,00 USDC nominales/);
 await page.locator('#amount').fill('-1');await page.locator('#calculator button').click();assert.equal(await page.locator('#amount').evaluate(el=>el.validity.valid),false);assert.equal(await page.locator('#result').textContent(),'90,00 USDC');
 await page.locator('#amount').fill('100');await page.locator('#calculator button').click();
 const question=page.getByText('¿Ya se puede comprar VUNIT?',{exact:true});await question.click();assert(await page.getByText('Esta página no ofrece una venta.',{exact:false}).isVisible());
 const config=await(await page.request.get('http://127.0.0.1:8791/token.json')).json();const networks=await(await page.request.get('http://127.0.0.1:8791/network-status.json')).json();assert.equal(config.mint,networks.devnet.mint);assert.equal(config.baseSupply,'10000000000000');assert.equal(config.containsLiveChainData,false);
 assert.equal((await page.request.get('http://127.0.0.1:8791/.secrets/devnet/wallet.json')).status(),404);
 assert.equal((await page.request.get('http://127.0.0.1:8791/.env')).status(),404);
 assert.equal((await page.request.get('http://127.0.0.1:8791/signer/')).status(),404);
 await mkdir(resolve(root,'web/docs/validation'),{recursive:true});
 for(const viewport of [{width:1440,height:1000},{width:390,height:844},{width:320,height:800}]){
 await page.setViewportSize(viewport);await page.goto('http://127.0.0.1:8791/');
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`Horizontal overflow at ${viewport.width}`);
 await page.screenshot({path:resolve(root,`web/docs/validation/website-${viewport.width}.png`),fullPage:true});
 }
 await page.emulateMedia({reducedMotion:'reduce'});assert.equal(await page.evaluate(()=>getComputedStyle(document.documentElement).scrollBehavior),'auto');

 assert.deepEqual(external,[]); // Loading the site must never automatically query Solana.
 await page.locator('#test-network').selectOption('localnet');
 assert(await page.locator('#localnet-panel').isVisible());
 assert.match(await page.locator('#local-supply').textContent(),/10.000 VUNIT · solo Localnet/);
 assert.match(await page.locator('#local-authority').textContent(),/Presente/);
 assert.match(await page.locator('#testing-status').textContent(),/No verifica/);
 assert.equal(await page.locator('#localnet-panel a[href*="explorer"]').count(),0);
 await page.locator('.local-signatures summary').click();
 assert.equal(await page.locator('#local-transactions dd').count(),5);
 assert(await page.locator('#local-pool').isVisible());
 assert.equal(await page.locator('#local-pool-vunit').textContent(),'1.000 VUNIT');
 assert.equal(await page.locator('#local-pool-quote').textContent(),'100 MOCK-USDC');
 assert.equal(await page.locator('#local-founder-balance').textContent(),'9.000 VUNIT');
 assert.equal(await page.locator('#local-pool-share').textContent(),'99,999999 %');
 assert.match(await page.locator('#local-pool-lp').textContent(),/titularidad verificada/);
 assert.match(await page.locator('#local-swap-check').textContent(),/no enviada/);
 assert.equal(await page.locator('#local-pool-lock').textContent(),'Sin bloqueo configurado');
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Local pool view must fit narrow mobile screens');
 await page.locator('#localnet-panel').screenshot({path:resolve(root,'web/docs/validation/testing-localnet-mobile.png')});
 await page.setViewportSize({width:1440,height:1000});
 await page.locator('#localnet-panel').screenshot({path:resolve(root,'web/docs/validation/testing-localnet-desktop.png')});
 await page.locator('#test-network').selectOption('devnet');
 const calls=[];let mode='ok';
 await page.route('https://api.devnet.solana.com/',async route=>{
  const request=JSON.parse(route.request().postData());calls.push(request.method);
  if(mode==='rate-limit'){await route.fulfill({status:429,body:'Rate limited'});return;}
  if(mode==='network-error'){await route.abort('failed');return;}
  const result=request.method==='getTokenSupply'?{context:{slot:123},value:{amount:'10000000000000',decimals:9,uiAmount:10000,uiAmountString:'10000'}}:request.method==='getGenesisHash'?(mode==='wrong-network'?'mainnet-fixture':'EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG'):{context:{slot:123},value:mode==='invalid-balance'?-1:mode==='zero'?0:500000000};
  await route.fulfill({json:{jsonrpc:'2.0',id:request.id,result}});
 });
 assert.equal(calls.length,0);
 await page.locator('#devnet-refresh').click();
 await page.waitForFunction(()=>document.querySelector('#testing-status').dataset.state==='success');
 assert.equal(await page.locator('#devnet-balance').textContent(),'0,5 SOL de Devnet');
 assert.deepEqual(calls,networks.devnet.mint?['getGenesisHash','getBalance','getTokenSupply']:['getGenesisHash','getBalance']);
 if(networks.devnet.mint)assert.equal(await page.locator('#devnet-supply').textContent(),'10.000 VUNIT');
 assert.match(await page.locator('#devnet-explorer').getAttribute('href'),/cluster=devnet/);
 await page.setViewportSize({width:1440,height:1000});
 await page.locator('#pruebas').screenshot({path:resolve(root,'web/docs/validation/testing-devnet-desktop.png')});
 for(const testMode of ['wrong-network','rate-limit','invalid-balance','network-error']){
  mode=testMode;const previous=calls.length;
  await page.locator('#devnet-refresh').click();
  await page.waitForFunction(()=>document.querySelector('#testing-status').dataset.state==='error');
  assert.equal(await page.locator('#devnet-balance').textContent(),'No disponible');
  if(testMode==='wrong-network')assert.equal(calls.length,previous+1,'Wrong network must stop before querying balance');
  assert(!(await page.locator('#devnet-refresh').isDisabled()));
 }
 mode='zero';await page.locator('#devnet-refresh').click();
 await page.waitForFunction(()=>document.querySelector('#testing-status').dataset.state==='success');
 assert.equal(await page.locator('#devnet-balance').textContent(),'0 SOL de Devnet');
 assert.match(await page.locator('#testing-status').textContent(),/no tiene SOL/);
 assert(calls.every(method=>['getGenesisHash','getBalance','getTokenSupply'].includes(method)));
 assert.equal(await page.locator('button').filter({hasText:/firmar|airdrop|mint/i}).count(),0);
 assert.deepEqual(errors,[]);

 const report=JSON.parse(await readFile(resolve(root,'web/artifacts/build-report.json'),'utf8'));assert(report.totalBytes<100000);assert.equal(report.files.length,8);
 console.log('PASS: desktop/mobile/320px layout, calculator and validation, keyboard skip link, FAQ, public config, 404 isolation, reduced motion, no runtime errors, no automatic RPC requests; explicit Devnet reads, genesis rejection, rate-limit/network/invalid-balance errors, retry, local snapshot and no signing.');
 console.log(`Static payload: ${report.totalBytes} bytes. No AWS resources or charges created.`);
}finally{await browser?.close();server.kill('SIGTERM');}
