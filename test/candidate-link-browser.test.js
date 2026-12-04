import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname,resolve,sep} from 'node:path';
import {chromium} from 'playwright';
test('link público abre a candidatura, inclusive para usuário já conectado',async t=>{
 const root=resolve('.'),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2'};
 const server=createServer(async(req,res)=>{try{let path=new URL(req.url,'http://localhost').pathname;if(path==='/candidate-se'){res.writeHead(302,{Location:'/candidate-se/'});return res.end()}if(path.endsWith('/'))path+='index.html';let file=resolve(root,'.'+path);if(!file.startsWith(root+sep))throw Error();let bytes;try{bytes=await readFile(file)}catch{file=resolve(root,'public','.'+path);bytes=await readFile(file)}res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream'});res.end(bytes)}catch{res.writeHead(404);res.end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>server.close());const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome-stable',args:['--no-sandbox']});t.after(()=>browser.close());
 const page=await browser.newPage();await page.route('https://atlas-rp-api.atlas-mecanica-rp.workers.dev/**',route=>{const p=new URL(route.request().url()).pathname;return route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(p==='/me'?{user:{id:'u',username:'dono',role:'owner'}}:{})})});
 const base=`http://127.0.0.1:${server.address().port}`;
 await page.goto(`${base}/candidate-se`);await page.getByRole('heading',{name:'Candidate-se'}).waitFor();assert.equal(await page.locator('#candidate-form').count(),1);await page.reload();await page.getByRole('heading',{name:'Candidate-se'}).waitFor();await page.getByRole('button',{name:'Voltar ao login'}).click();await page.getByRole('heading',{name:'Acessar a mecânica'}).waitFor();
 await page.evaluate(()=>sessionStorage.setItem('atlas-session','a'.repeat(64)));await page.goto(`${base}/candidate-se`);await page.getByRole('heading',{name:'Candidate-se'}).waitFor();await page.getByRole('button',{name:'Voltar ao login'}).click();await page.getByRole('button',{name:'Minha conta'}).first().waitFor();assert.equal(await page.evaluate(()=>sessionStorage.getItem('atlas-session')),'a'.repeat(64));
});
