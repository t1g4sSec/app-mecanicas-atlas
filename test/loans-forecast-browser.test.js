import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
test('previsto mostra somente a parte do caixa nos empréstimos concedidos',async t=>{
 const server=createServer(async(req,res)=>{if(req.url==='/'){res.writeHead(200,{'Content-Type':'text/html'});res.end('<div id="finance"></div><script type="module">import {mountFinance} from "/src/finance.js"; mountFinance(document.querySelector("#finance"));</script>');return}try{const f=await readFile('.'+req.url);res.writeHead(200,{'Content-Type':'text/javascript'});res.end(f)}catch{res.writeHead(404);res.end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>server.close());const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome-stable',args:['--no-sandbox']});t.after(()=>browser.close());const page=await browser.newPage();
 await page.route('https://atlas-rp-api.atlas-mecanica-rp.workers.dev/**',route=>{const path=new URL(route.request().url()).pathname;let data={};if(path==='/me')data={user:{id:'u',role:'manager'}};if(path==='/finance')data={balances:{clean:0,dirty:0},entries:[],washes:[],forecasts:[]};if(path==='/loans')data={contracts:[{kind:'given',balanceCents:120000,shopRemainingCents:105000,client_name:'Ana',actor_name:'mec',due_at:Date.now()}]};return route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(data)})});
 await page.addInitScript(()=>sessionStorage.setItem('atlas-session','a'.repeat(64)));await page.goto(`http://127.0.0.1:${server.address().port}`);await page.getByRole('tab',{name:'Previsto'}).click();await page.getByText('Empréstimo (parte do baú): Ana').waitFor();const text=await page.locator('#finance-list').textContent();assert.match(text,/1\.050,00 limpos/);assert.match(text,/1\.312,50 sujos/);
});
