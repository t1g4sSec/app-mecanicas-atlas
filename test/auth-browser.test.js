import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname, resolve, sep} from 'node:path';
import {chromium} from 'playwright';

test('tela de login, cadastro e saída', async t => {
  const root = resolve('.');
  const types = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2'};
  const server = createServer(async (req, res) => {
    try {
      const path = new URL(req.url, 'http://localhost').pathname;
      const local = path === '/' ? '/index.html' : path;
      const file = resolve(root, '.' + local);
      if (!file.startsWith(root + sep)) throw new Error('invalid path');
      let bytes; try { bytes = await readFile(file); } catch { bytes = await readFile(resolve(root, 'public', '.' + local)); }
      res.writeHead(200, {'Content-Type':types[extname(file)] || 'application/octet-stream'}); res.end(bytes);
    } catch { res.writeHead(404); res.end(); }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH || '/usr/bin/google-chrome-stable', args:['--no-sandbox']});
  t.after(() => browser.close());
  const page = await browser.newPage();
  const users = [{id:'11111111-1111-1111-1111-111111111111', username:'dono',role:'owner',active:1}];
  const applications = [];
  await page.route('https://atlas-rp-api.atlas-mecanica-rp.workers.dev/**', async route => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    let data = {};
    if (path === '/login') data = {token:'a'.repeat(64),user:users[0]};
    if (path === '/me') data = {user:users[0]};
    if (path === '/users' && request.method() === 'GET') data = {users};
    if (path === '/users' && request.method() === 'POST') { const input = request.postDataJSON(); users.push({id:'22222222-2222-2222-2222-222222222222', ...input, active:1}); data = {user:users.at(-1)}; }
    if (path === '/candidates' && request.method() === 'POST') { applications.push({...request.postDataJSON(),status:'pending',created_at:Date.now()}); data = {ok:true}; }
    if (path === '/candidates' && request.method() === 'GET') data = {candidates:applications};
    if (path.match(/^\/candidates\/[^/]+\/review$/)) { applications[0].status = request.postDataJSON().status; applications[0].reviewer = 'dono'; data = {ok:true}; }
    await route.fulfill({status:200, contentType:'application/json', headers:{'access-control-allow-origin':'*'},body:JSON.stringify(data)});
  });
  await page.setViewportSize({width:360,height:600});
  await page.goto(`http://127.0.0.1:${server.address().port}`);
  await page.getByRole('button',{name:'Candidate-se'}).click();
  await page.locator('#candidate-form [name=name]').fill('Pessoa Teste');
  await page.locator('#candidate-form [name=passport]').fill('1234');
  await page.locator('#candidate-form [name=discord]').fill('pessoa.teste');
  await page.locator('#candidate-form [name=introduction]').fill('Quero fazer parte da equipe.');
  await page.getByRole('button',{name:'Enviar candidatura'}).click();
  await page.getByText('Candidatura enviada!',{exact:false}).waitFor();
  await page.getByRole('button',{name:'Voltar ao login'}).click();
  await page.locator('[name=username]').fill('dono');
  await page.locator('[name=password]').fill('senha-segura-de-teste');
  await page.getByRole('button',{name:'Entrar'}).click();
  for (const width of [320, 375, 760]) {
    await page.setViewportSize({width, height:700});
    const more = page.getByRole('button',{name:'Mais',exact:true});
    await more.waitFor();
    assert.equal(await more.evaluate(element => { const r = element.getBoundingClientRect(); return element.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); }), true, `Mais deve ficar livre em ${width}px`);
    await more.click();
    await page.getByRole('button',{name:'Minha conta'}).click();
    await page.getByRole('heading',{name:'Minha conta'}).waitFor();
    await page.locator('.account-dialog').getByRole('button',{name:'Fechar'}).click();
  }
  await page.setViewportSize({width:1280,height:800});
  await page.getByRole('button',{name:'Candidatos',exact:true}).click();
  await page.getByText('Pessoa Teste').waitFor();
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button',{name:'Aprovar',exact:true}).click();
  await page.getByText('Situação: Aprovada · dono').waitFor();
  await page.locator('.candidates-dialog').getByRole('button',{name:'Fechar'}).click();
  await page.getByRole('button',{name:'Minha conta'}).click();
  await page.locator('#create-user [name=username]').fill('digao');
  await page.locator('#create-user [name=password]').fill('senha-gerente-teste');
  await page.locator('#create-user [name=role]').selectOption('manager');
  await page.getByRole('button',{name:'Cadastrar'}).click();
  await page.getByText('Usuário cadastrado.').waitFor();
  assert.equal(users.at(-1).username, 'digao');
  assert.equal(users.at(-1).role, 'manager');
  await page.getByRole('button',{name:'Sair',exact:true}).click();
  await page.getByRole('button',{name:'Entrar'}).waitFor();
});
