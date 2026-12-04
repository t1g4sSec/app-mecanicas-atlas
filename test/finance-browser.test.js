import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
test('gerência revisa lançamento e lavagem e recupera resposta incerta', async t => {
  const server = createServer(async (req,res) => {
    if (req.url === '/') { res.writeHead(200,{'Content-Type':'text/html'}); res.end('<div id="finance"></div><script type="module">import {mountFinance} from "/src/finance.js"; mountFinance(document.querySelector("#finance"));</script>'); return; }
    try { const data = await readFile('.' + req.url); res.writeHead(200,{'Content-Type':'text/javascript'}); res.end(data); } catch { res.writeHead(404); res.end(); }
  });
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve)); t.after(() => server.close());
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH || '/usr/bin/google-chrome-stable',args:['--no-sandbox']}); t.after(() => browser.close());
  const page = await browser.newPage(), keys = []; let fail = true, balances = {clean:0,dirty:0};
  await page.route('https://atlas-rp-api.atlas-mecanica-rp.workers.dev/**', async route => {
    const req = route.request(), path = new URL(req.url()).pathname; let data = {};
    if (path === '/me') data = {user:{id:'u',role:'manager'}};
    else if (path === '/finance' && req.method() === 'GET') data = {balances,entries:[],washes:[]};
    else if (path === '/finance/entries') { balances = {clean:0,dirty:10000}; data = {ok:true}; }
    else if (path === '/finance/washes') {
      keys.push(req.headers()['idempotency-key']); if (fail) {fail = false; return route.abort('failed');}
      assert.equal(req.postDataJSON().fee_basis_points,2000); balances = {clean:8000,dirty:0}; data = {ok:true};
    }
    await route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(data)});
  });
  await page.addInitScript(() => sessionStorage.setItem('atlas-session','a'.repeat(64)));
  await page.goto(`http://127.0.0.1:${server.address().port}`);
  await page.getByRole('heading',{name:'Nova entrada ou saída'}).waitFor();
  await page.locator('#finance-type').selectOption('dirty'); await page.locator('#finance-amount').fill('100,00'); await page.locator('#finance-title').fill('Doação'); await page.locator('#finance-category').fill('doação');
  page.once('dialog', dialog => dialog.accept()); await page.getByRole('button',{name:'Revisar lançamento'}).click(); await page.locator('#finance-status').getByText('Operação confirmada.').waitFor();
  await page.locator('#wash-amount').fill('100'); await page.locator('#wash-rate').fill('20'); await page.locator('#wash-title').fill('Parceiro');
  assert.match(await page.locator('#wash-preview').textContent(),/80,00 limpos/);
  page.once('dialog', dialog => dialog.accept()); await page.getByRole('button',{name:'Revisar lavagem'}).click();
  await page.locator('#finance-status').getByText('Resultado incerto.',{exact:false}).waitFor(); await page.getByRole('button',{name:'Repetir operação'}).click();
  await page.locator('#finance-status').getByText('Operação confirmada.').waitFor(); assert.equal(keys.length,2); assert.equal(keys[0],keys[1]); assert.match(await page.locator('#finance-balances').textContent(),/80,00/);
});
