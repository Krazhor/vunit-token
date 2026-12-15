import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {networkName, root} from '../src/runtime.js';
import {readFileSync} from 'node:fs';
test('unknown networks cannot fall back to devnet',()=> {assert.throws(()=>networkName('mainet'));assert.equal(networkName('mainnet'),'mainnet');});
test('mainnet CLI mutation is rejected before RPC or secret access',()=> {
 for(const action of ['token:create','token:mint','token:metadata','token:revoke-authorities','pool:create','pool:add-liquidity','wallet:fund']) {
 const child=spawnSync(process.execPath,['--import','tsx','scripts/cli.ts',action,'--network','mainnet'],{cwd:root,encoding:'utf8'});
 assert.equal(child.status,1);assert.match(child.stderr,/Mainnet CLI writes are disabled/);
 }
});
test('configuration preserves project identity and disables unsupported mechanisms',()=> {
 const c=JSON.parse(readFileSync(`${root}/config/token.json`,'utf8'));
 assert.equal(c.tokenName,'Venezuela Unida');assert.equal(c.symbol,'VUNIT');assert.equal(c.decimals,9);
 for(const k of ['airdropEnabled','additionalMintingEnabled','freezeAuthorityEnabled'])assert.equal(c[k],false);
});
test('localnet is explicit and refuses a remote RPC before any key access',()=> {
 assert.equal(networkName('localnet'),'localnet');
 const child=spawnSync(process.execPath,['--import','tsx','scripts/cli.ts','wallet:create','--network','localnet'],{cwd:root,env:{...process.env,LOCALNET_RPC_URL:'https://api.devnet.solana.com'},encoding:'utf8'});
 assert.equal(child.status,1);assert.match(child.stderr,/Localnet RPC must use a loopback address/);
});
test('mock quote asset creation rejects both public networks before any RPC write',()=> {
 for(const network of ['devnet','mainnet']) {
  const child=spawnSync(process.execPath,['--import','tsx','scripts/cli.ts','localnet:usdc:create','--network',network],{cwd:root,encoding:'utf8'});
  assert.equal(child.status,1);assert.match(child.stderr,/Mock USDC is restricted to localnet/);
 }
});
