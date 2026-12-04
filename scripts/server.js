import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
const root=resolve(process.argv[2]||'.');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.webmanifest':'application/manifest+json'};
createServer(async(req,res)=>{try{let path=decodeURIComponent(new URL(req.url,'http://localhost').pathname);if(path==='/candidate-se'){res.writeHead(302,{Location:'/candidate-se/'});res.end();return}if(path.endsWith('/'))path+='index.html';let file=resolve(root,'.'+path);if(!file.startsWith(root+sep))throw Error();let data;try{data=await readFile(file)}catch{if(root===resolve('.') && !path.startsWith('/src/'))data=await readFile(resolve(root,'public','.'+path));else throw Error()}res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream'});res.end(data)}catch{res.writeHead(404);res.end('Não encontrado')}}).listen(4173,'0.0.0.0',()=>console.log('http://localhost:4173'));
