import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
const types={'index.html':'text/html; charset=utf-8','cloud-config.js':'text/javascript','sw.js':'text/javascript','manifest.webmanifest':'application/manifest+json','icon-192.png':'image/png','icon-512.png':'image/png'};
createServer(async(req,res)=>{const p=new URL(req.url,'http://localhost').pathname;const name=p==='/'?'index.html':p.slice(1);if(!Object.hasOwn(types,name)){res.writeHead(404).end();return;}try{res.writeHead(200,{'Content-Type':types[name],'Cache-Control':'no-cache'});res.end(await readFile('dist/'+name));}catch{res.end();}}).listen(8080,'127.0.0.1',()=>console.log('http://127.0.0.1:8080'));
