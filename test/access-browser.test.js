import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname, resolve, sep} from 'node:path';
import {chromium} from 'playwright';

test('auxiliar acessa serviços legais e não vê as calculadoras ilícitas', async t => {
  const root = resolve('.'), types = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2'};
  const server = createServer(async (req,res) => {
    try { const path = new URL(req.url,'http://localhost').pathname; const local = path === '/' ? '/index.html' : path; const file = resolve(root,'.'+local); if (!file.startsWith(root+sep)) throw new Error(); let data; try {data=await readFile(file);} catch {data=await readFile(resolve(root,'public','.'+local));} res.writeHead(200,{'Content-Type':types[extname(file)] || 'application/octet-stream'}); res.end(data); }
    catch {res.writeHead(404);res.end();}
  });
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve)); t.after(() => server.close());
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH || '/usr/bin/google-chrome-stable',args:['--no-sandbox']}); t.after(() => browser.close());
  const page = await browser.newPage({viewport:{width:1280,height:800}});
  await page.addInitScript(() => sessionStorage.setItem('atlas-session','a'.repeat(64)));
  await page.route('https://atlas-rp-api.atlas-mecanica-rp.workers.dev/**', async route => {
    const path = new URL(route.request().url()).pathname;
    const data = path === '/me' ? {user:{id:'u',username:'auxiliar',role:'assistant'}} : path === '/password-resets/mine' ? {request:null} : {};
    await route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(data)});
  });
  await page.goto(`http://127.0.0.1:${server.address().port}/#/armas`);
  await page.getByRole('heading',{name:'Consertos',exact:true}).waitFor();
  assert.equal(await page.locator('a[href="#/ilegal"]').count(),0);
  assert.equal(await page.locator('.mobile-nav a[href="#/armas"]').count(),0);
  await page.evaluate(() => {location.hash = '#/emprestimos';});
  await page.getByRole('heading',{name:'Consertos',exact:true}).waitFor();
  await page.evaluate(() => {location.hash = '#/guincho';});
  await page.getByRole('heading',{name:'Guincho',exact:true}).waitFor();
  await page.evaluate(() => {location.hash = '#/customizacoes';});
  await page.getByRole('heading',{name:'Customizações',exact:true}).waitFor();
  const turbo = page.locator('#panel-customizacoes .line').filter({hasText:'Turbo'});
  assert.match(await turbo.textContent(),/320\.000/);
  assert.match(await turbo.textContent(),/352\.000/);
  await page.getByText('Valores propostos; peças ainda indisponíveis no servidor.').waitFor();
  await page.getByLabel(/Turbo/).check();
  await page.getByLabel(/Pintura/).check();
  assert.match(await page.locator('#customization-quote').textContent(),/369\.000/);
  assert.match(await page.locator('#customization-quote').textContent(),/2\.000/);
  await page.evaluate(() => {location.hash = '#/itens-legais';});
  await page.getByRole('heading',{name:'Itens legais',level:1,exact:true}).waitFor();
  await page.getByText('O mecânico compra com dinheiro próprio e recebe o valor integral da venda.',{exact:false}).waitFor();
  assert.match(await page.locator('.line').filter({hasText:'Galão de gasolina'}).textContent(),/10\.000/);
});

test('dono altera cargo após revisão e a lista reflete a mudança', async t => {
  const root = resolve('.'), types = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2'};
  const server = createServer(async (req,res) => {
    try { const path = new URL(req.url,'http://localhost').pathname; const local = path === '/' ? '/index.html' : path; const file = resolve(root,'.'+local); if (!file.startsWith(root+sep)) throw new Error(); let data; try {data=await readFile(file);} catch {data=await readFile(resolve(root,'public','.'+local));} res.writeHead(200,{'Content-Type':types[extname(file)] || 'application/octet-stream'}); res.end(data); }
    catch {res.writeHead(404);res.end();}
  });
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve)); t.after(() => server.close());
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH || '/usr/bin/google-chrome-stable',args:['--no-sandbox']}); t.after(() => browser.close());
  const page = await browser.newPage({viewport:{width:1280,height:800}}), owner = {id:'11111111-1111-4111-8111-111111111111',username:'dono',role:'owner',active:1}, target = {id:'22222222-2222-4222-8222-222222222222',username:'joao',role:'mechanic',active:1};
  let operationKey;
  await page.addInitScript(() => sessionStorage.setItem('atlas-session','a'.repeat(64)));
  await page.route('https://atlas-rp-api.atlas-mecanica-rp.workers.dev/**', async route => {
    const req = route.request(), path = new URL(req.url()).pathname; let data = {};
    if (path === '/me') data = {user:owner};
    else if (path === '/users' && req.method() === 'GET') data = {users:[owner,target]};
    else if (path === '/password-resets') data = {requests:[]};
    else if (path === '/password-resets/mine') data = {request:null};
    else if (path === `/users/${target.id}/role`) { operationKey=req.headers()['idempotency-key']; target.role=req.postDataJSON().role; data={user_id:target.id,role:target.role}; }
    await route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(data)});
  });
  await page.goto(`http://127.0.0.1:${server.address().port}`);
  await page.locator('.sidebar [data-account]').click();
  await page.getByRole('heading',{name:'Usuários'}).waitFor();
  await page.getByLabel('Cargo de joao').selectOption('manager');
  page.once('dialog', async dialog => { assert.match(dialog.message(),/Gerente/); await dialog.accept(); });
  await page.locator('.account-row').filter({hasText:'joao'}).getByRole('button',{name:'Alterar cargo'}).click();
  await page.getByText('joao · Gerente',{exact:true}).waitFor();
  assert.match(operationKey,/^[0-9a-f-]{36}$/);
});
