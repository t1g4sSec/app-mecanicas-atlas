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
  let signedIn = users[0];
  let pendingReset = null;
  await page.route('https://atlas-rp-api.atlas-mecanica-rp.workers.dev/**', async route => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    let data = {};
    if (path === '/login') data = {token:'a'.repeat(64),user:signedIn};
    if (path === '/me') data = {user:signedIn};
    if (path === '/users' && request.method() === 'GET') data = {users};
    if (path === '/users' && request.method() === 'POST') { const input = request.postDataJSON(); users.push({id:'22222222-2222-2222-2222-222222222222', ...input, active:1}); data = {user:users.at(-1)}; }
    if (path === '/users/invite' && request.method() === 'POST') { const input = request.postDataJSON(); users.push({id:'22222222-2222-2222-2222-222222222222', ...input, active:0, pending:1}); data = {user:users.at(-1), token:'b'.repeat(64)}; }
    if (path === '/password-link/use' && request.method() === 'POST') data = {ok:true};
    if (path === '/password-resets' && request.method() === 'GET') data = {requests:[]};
    if (path === '/password-resets/mine' && request.method() === 'GET') data = {request:pendingReset};
    if (path.match(/^\/password-resets\/[^/]+\/response$/)) { pendingReset = null; data = {ok:true}; }
    if (path === '/candidates' && request.method() === 'POST') { applications.push({...request.postDataJSON(),status:'pending',created_at:Date.now()}); data = {ok:true}; }
    if (path === '/candidates' && request.method() === 'GET') data = {candidates:applications};
    if (path.match(/^\/candidates\/[^/]+\/scores$/)) { const data = JSON.parse(applications[0].introduction); data.manualScores = request.postDataJSON().scores; applications[0].introduction = JSON.stringify(data); }
    if (path.match(/^\/candidates\/[^/]+\/review$/)) { applications[0].status = request.postDataJSON().status; applications[0].reviewer = 'dono'; data = {ok:true}; }
    await route.fulfill({status:200, contentType:'application/json', headers:{'access-control-allow-origin':'*'},body:JSON.stringify(data)});
  });
  await page.setViewportSize({width:360,height:600});
  await page.goto(`http://127.0.0.1:${server.address().port}`);
  await page.getByRole('button',{name:'Candidate-se'}).click();
  await page.locator('#candidate-form [name=name]').fill('Pessoa Teste');
  await page.locator('#candidate-form [name=age]').fill('25');
  await page.locator('#candidate-form [name=discord]').fill('pessoa.teste');
  await page.getByRole('button',{name:'Próximo'}).click();
  await page.locator('[name=personality]').fill('Personalidade tranquila.');
  await page.getByLabel('Segunda-feira').check();
  await page.locator('[name=schedule]').fill('À noite');
  await page.locator('[name=helicopter]').selectOption({index:1});
  await page.getByRole('button',{name:'Próximo'}).click();
  await page.getByRole('button',{name:'Anterior'}).click();
  assert.equal(await page.locator('[name=schedule]').inputValue(), 'À noite');
  await page.getByRole('button',{name:'Próximo'}).click();
  for (let i = 0; i < 3; i++) {
    for (const field of await page.locator('.candidate-page:visible select').all()) await field.selectOption({index:1});
    for (const field of await page.locator('.candidate-page:visible textarea').all()) await field.fill('Minha resposta para esta pergunta.');
    await page.getByRole('button',{name:'Próximo'}).click();
  }
  for (const field of await page.locator('.candidate-page:visible select').all()) await field.selectOption({index:1});
  assert.equal(await page.locator('#candidate-progress').getAttribute('value'), '100');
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
  await page.setViewportSize({width:320,height:700});
  const armsShortcut = page.locator('.mobile-nav a[href="#/armas"]');
  assert.equal(await armsShortcut.isVisible(), true);
  await armsShortcut.click();
  await page.getByRole('heading',{name:'Armas curtas',level:1}).waitFor();
  assert.equal(await armsShortcut.getAttribute('aria-current'), 'page');
  await page.getByRole('button',{name:'Mais',exact:true}).click();
  assert.equal(await page.locator('#more a[href="#/emprestimos"]').isVisible(), true);
  assert.equal(await page.locator('#more a[href="#/financeiro"]').isVisible(), true);
  await page.locator('#more [data-close]').click();
  await page.setViewportSize({width:1280,height:800});
  await page.getByRole('button',{name:'Candidatos',exact:true}).click();
  await page.getByRole('button',{name:/Pessoa Teste.*Idade: 25.*Discord: pessoa.teste.*Situação: Em análise/}).click();
  await page.getByText('Personagem e disponibilidade', {exact:true}).waitFor();
  await page.getByText('Avaliação incompleta: 21 pontos · 13 de 16 respostas avaliadas').waitFor();
  for (const field of await page.locator('.candidate-manual-score select').all()) await field.selectOption('2');
  await page.getByRole('button',{name:'Salvar notas'}).click();
  await page.getByText('Nota final: 27 de 32 pontos').waitFor();
  await page.getByText('Pré-análise: Recomendado aprovação', {exact:true}).waitFor();
  for (const field of await page.locator('.candidate-manual-score select').all()) await field.selectOption('0');
  await page.getByRole('button',{name:'Salvar notas'}).click();
  await page.getByText('Pré-análise: Recomendado aprovação com ressalvas', {exact:true}).waitFor();
  await page.getByText('Sim, prefiro não questionar', {exact:true}).waitFor();
  await page.getByText('UUID no jogo', {exact:true}).waitFor();
  await page.getByText('Minha resposta para esta pergunta.').first().waitFor();
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button',{name:'Aprovar',exact:true}).click();
  await page.getByRole('button',{name:/Pessoa Teste.*Situação: Aprovado/}).waitFor();
  await page.locator('.candidates-dialog').getByRole('button',{name:'Fechar'}).click();
  await page.getByRole('button',{name:'Minha conta'}).click();
  await page.locator('#create-user [name=username]').fill('digao');
  await page.locator('#create-user [name=role]').selectOption('manager');
  await page.getByRole('button',{name:'Criar convite'}).click();
  await page.getByText('Link de convite criado.',{exact:false}).waitFor();
  const invitationUrl = await page.getByLabel('Link de convite').inputValue();
  assert.match(invitationUrl, /#\/definir-senha\?token=b{64}$/);
  assert.equal(users.at(-1).username, 'digao');
  assert.equal(users.at(-1).role, 'manager');
  await page.getByRole('button',{name:'Sair',exact:true}).click();
  await page.getByRole('button',{name:'Entrar'}).waitFor();
  await page.goto(invitationUrl);
  await page.locator('#password-link-form [name=password]').fill('senha-gerente-teste');
  await page.locator('#password-link-form [name=confirm]').fill('senha-gerente-teste');
  await page.getByRole('button',{name:'Salvar senha'}).click();
  await page.getByText('Senha definida.',{exact:false}).waitFor();
  await page.getByRole('button',{name:'Ir para login'}).click();
  await page.getByRole('button',{name:'Entrar'}).waitFor();
  signedIn = {id:'44444444-4444-4444-8444-444444444444', username:'mec',role:'mechanic',active:1};
  pendingReset = {id:'55555555-5555-4555-8555-555555555555',status:'waiting',created_at:Date.now(),available_at:Date.now()+600000};
  await page.locator('[name=username]').fill('mec');
  await page.locator('[name=password]').fill('senha-segura-de-teste');
  await page.getByRole('button',{name:'Entrar'}).click();
  await page.getByRole('heading',{name:'Recuperação de acesso'}).waitFor();
  await page.getByRole('button',{name:'Não solicitei'}).click();
  assert.equal(pendingReset,null);
});
