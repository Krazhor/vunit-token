import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {root} from '../src/runtime.js';
const port=Number(process.env.SIGNER_PORT||8787);
const routes:Record<string,[string,string]>={ '/':['signer/index.html','text/html'], '/style.css':['signer/style.css','text/css'], '/app.js':['signer/app.js','application/javascript'], '/web3.js':['node_modules/@solana/web3.js/lib/index.iife.min.js','application/javascript'], '/prepared':['deployments/mainnet/prepared.json','application/json'] };
createServer((req,res)=>{
 if(req.method!=='GET'||!req.headers.host||!['127.0.0.1:'+port,'localhost:'+port].includes(req.headers.host)){res.writeHead(403);res.end();return;}
 const route=routes[req.url||''];if(!route){res.writeHead(404);res.end();return;}
 try{const data=readFileSync(resolve(root,route[0]));res.writeHead(200,{'Content-Type':route[1]+'; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self'; connect-src https: http://127.0.0.1:*; frame-ancestors 'none'; base-uri 'none'"});res.end(data);}catch{res.writeHead(404);res.end('No preparation available');}
}).listen(port,'127.0.0.1',()=>console.log(`Phantom transaction review: http://127.0.0.1:${port}`));
