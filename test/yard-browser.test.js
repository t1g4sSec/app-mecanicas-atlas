import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';

test('pátio recupera resposta incerta com a mesma chave', async t => {
  const server = createServer(async (req, res) => {
    if (req.url === '/') { res.writeHead(200, {'Content-Type':'text/html'}); res.end('<div id="yard"></div><script type="module">import {mountYard} from "/src/yard.js"; mountYard(document.querySelector("#yard"));</script>'); return; }
    try { const data = await readFile('.' + req.url); res.writeHead(200, {'Content-Type':'text/javascript'}); res.end(data); } catch { res.writeHead(404); res.end(); }
  });
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve)); t.after(() => server.close());
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH || '/usr/bin/google-chrome-stable',args:['--no-sandbox']}); t.after(() => browser.close());
  const page = await browser.newPage();
  const id = '11111111-1111-4111-8111-111111111111', vehicle = '22222222-2222-4222-8222-222222222222';
  const entries = [{id:vehicle,vehicle:'Carro',owner_name:'Cliente',collected_by:id,tow_name:'mec',registrar_name:'mec',registered_at:Date.now()}];
  const keys = []; let fail = true;
  await page.route('https://atlas-rp-api.atlas-mecanica-rp.workers.dev/**', async route => {
    const req = route.request(), path = new URL(req.url()).pathname; let data = {};
    if (path === '/me') data = {user:{id,username:'mec'}};
    else if (path === '/yard/users') data = {users:[{id,username:'mec'}]};
    else if (path === '/yard' && req.method() === 'GET') data = {vehicles:entries,server_time:Date.now()};
    else if (path.endsWith('/outcome')) {
      keys.push(req.headers()['idempotency-key']);
      if (fail) { fail = false; return route.abort('failed'); }
      Object.assign(entries[0],{kind:'pickup',outcome_actor_name:'mec',occurred_at:Date.now(),amount_cents:1000000,action_share_cents:300000,tow_share_cents:700000}); data = {ok:true};
    }
    await route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(data)});
  });
  await page.addInitScript(() => { sessionStorage.setItem('atlas-session','a'.repeat(64)); localStorage.setItem('atlas-patio-v1','[{"old":true}]'); const clock = Date.now; Date.now = () => clock() + 86400000; });
  await page.goto(`http://127.0.0.1:${server.address().port}`);
  await page.getByText('Carro',{exact:true}).waitFor();
  assert.equal(await page.evaluate(() => localStorage.getItem('atlas-patio-v1')),null);
  assert.equal(await page.getByRole('button',{name:'Desmanche'}).isDisabled(),true);
  page.once('dialog', async dialog => { assert.match(dialog.message(), /3\.000,00/); await dialog.accept(); });
  await page.getByRole('button',{name:'Retirada paga'}).click();
  await page.locator('#yard-status').getByText('Resultado incerto.',{exact:false}).waitFor();
  await page.getByRole('button',{name:'Repetir operação'}).click();
  await page.getByText('Operação confirmada.').waitFor();
  assert.equal(keys.length,2); assert.equal(keys[0],keys[1]);
  await page.getByText('Retirada paga por mec',{exact:false}).waitFor();
});
