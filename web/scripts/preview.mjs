import{createServer}from'node:http';
import{readFile}from'node:fs/promises';
import{resolve,dirname}from'node:path';
import{fileURLToPath}from'node:url';
const dist=resolve(dirname(fileURLToPath(import.meta.url)),'../dist');
const port=Number(process.env.VUNIT_WEB_PORT||8790);
const routes={'/':'index.html','/index.html':'index.html','/styles.css':'styles.css','/app.js':'app.js','/testing.js':'testing.js','/network-status.json':'network-status.json','/token.json':'token.json','/assets/mark.svg':'assets/mark.svg','/404.html':'404.html'};
const types={html:'text/html',css:'text/css',js:'application/javascript',json:'application/json',svg:'image/svg+xml'};
const server=createServer(async(req,res)=>{
 if(req.method!=='GET'||!['127.0.0.1:'+port,'localhost:'+port].includes(req.headers.host)){res.writeHead(403);res.end();return;}
 const path=new URL(req.url,'http://localhost').pathname;const file=routes[path];
 try{const body=await readFile(resolve(dist,file||'404.html'));res.writeHead(file?200:404,{'Content-Type':types[(file||'404.html').split('.').pop()]+'; charset=utf-8','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self'; connect-src 'self' https://api.devnet.solana.com; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"});res.end(body);}catch{res.writeHead(503);res.end('Run npm run web:build first');}
});
server.listen(port,'127.0.0.1',()=>console.log(`VUNIT preview: http://127.0.0.1:${port}`));
