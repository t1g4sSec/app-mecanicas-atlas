const API = 'https://atlas-rp-api.atlas-mecanica-rp.workers.dev';
const TOKEN_KEY = 'atlas-session';
let token = sessionStorage.getItem(TOKEN_KEY);
let user;
const app = document.querySelector('#app');

async function api(path, options = {}) {
  const response = await fetch(API + path, {
    method: options.method || 'GET',
    headers: {...(token ? {Authorization: `Bearer ${token}`} : {}), ...(options.data ? {'Content-Type':'application/json'} : {})},
    body: options.data ? JSON.stringify(options.data) : undefined,
    cache: 'no-store',
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Não foi possível concluir a operação.');
  return data;
}

function login() {
  return new Promise(resolve => {
    function showLogin() {
    app.innerHTML = `<main class="auth-page"><section class="auth-card"><img src="./logo.webp" alt="Mecânica Atlas" class="auth-logo"><h1>Acessar a mecânica</h1><p>Entre com seu usuário e sua senha.</p><form id="login-form"><label>Usuário<input name="username" required autocomplete="username" autocapitalize="none" maxlength="32"></label><label>Senha<input name="password" type="password" required autocomplete="current-password" maxlength="256"></label><p class="auth-message" role="status"></p><button class="button" type="submit">Entrar</button></form><div class="candidate-invite"><p>Quer fazer parte da equipe?</p><button class="button secondary" id="candidate-open" type="button">Candidate-se</button></div></section></main>`;
    const form = app.querySelector('form');
    app.querySelector('#candidate-open').onclick = showApplication;
    form.addEventListener('submit', async event => {
      event.preventDefault();
      const button = form.querySelector('button');
      const message = form.querySelector('.auth-message');
      button.disabled = true; message.textContent = 'Entrando…';
      try {
        const result = await api('/login', {method:'POST', data:{username:form.username.value.trim(), password:form.password.value}});
        token = result.token; user = result.user; sessionStorage.setItem(TOKEN_KEY, token);
        form.password.value = '';
        resolve();
      } catch (error) { message.textContent = error instanceof TypeError ? 'Não foi possível conectar. Confira sua internet.' : error.message; }
      finally { button.disabled = false; }
    });
    }
    function showApplication() {
      const id = crypto.randomUUID();
      app.innerHTML = `<main class="auth-page"><section class="auth-card candidate-form"><h1>Candidate-se</h1><p>Conte um pouco sobre você para a gerência da mecânica.</p><form id="candidate-form"><label>Nome no jogo<input name="name" required minlength="2" maxlength="100" autocomplete="off"></label><label>ID ou passaporte<input name="passport" required maxlength="40" autocomplete="off"></label><label>Discord<input name="discord" required minlength="2" maxlength="100" autocomplete="off" placeholder="Seu usuário no Discord"></label><label>Apresentação<textarea name="introduction" required minlength="10" maxlength="1000" rows="4" placeholder="Conte por que quer entrar na mecânica"></textarea></label><p class="auth-message" role="status"></p><button class="button" type="submit">Enviar candidatura</button><button class="button secondary" id="candidate-back" type="button">Voltar ao login</button></form></section></main>`;
      app.querySelector('#candidate-back').onclick = showLogin;
      const form = app.querySelector('#candidate-form');
      form.onsubmit = async event => {
        event.preventDefault(); const button = form.querySelector('[type=submit]'); const message = form.querySelector('.auth-message');
        button.disabled = true; message.textContent = 'Enviando…';
        try {
          await api('/candidates',{method:'POST',data:{id,name:form.elements.name.value,passport:form.elements.passport.value,discord:form.elements.discord.value,introduction:form.elements.introduction.value}});
          form.replaceChildren(); const text = document.createElement('p'); text.setAttribute('role','status'); text.textContent = 'Candidatura enviada! A gerência vai analisar suas informações.'; form.append(text);
          const back = document.createElement('button'); back.type = 'button'; back.className = 'button secondary'; back.textContent = 'Voltar ao login'; back.onclick = showLogin; form.append(back);
        } catch (error) { message.textContent = error instanceof TypeError ? 'Não foi possível conectar. Confira sua internet e tente novamente.' : error.message; button.disabled = false; }
      };
    }
    showLogin();
  });
}

async function accounts(dialog) {
  const contents = dialog.querySelector('.account-content');
  contents.innerHTML = `<h2>Usuários</h2><p>Cadastre uma pessoa por vez. A senha precisa ter pelo menos 12 caracteres.</p><form id="create-user"><label>Usuário<input name="username" required pattern="[a-z0-9._-]{3,32}" autocomplete="off"></label><label>Senha inicial<input name="password" type="password" minlength="12" maxlength="256" required autocomplete="new-password"></label><label>Perfil<select name="role"><option value="mechanic">Mecânico</option>${user.role === 'owner' ? '<option value="manager">Gerente</option>' : ''}</select></label><button class="button" type="submit">Cadastrar</button></form><p class="auth-message" role="status"></p><div class="account-list"></div>`;
  const message = contents.querySelector('.auth-message');
  const list = contents.querySelector('.account-list');
  async function refresh() {
    list.replaceChildren();
    const result = await api('/users');
    for (const item of result.users) {
      const row = document.createElement('div'); row.className = 'account-row';
      const label = document.createElement('span');
      label.textContent = `${item.username} · ${{owner:'Dono', manager:'Gerente', mechanic:'Mecânico'}[item.role]}${item.active ? '' : ' · Desativado'}`;
      row.append(label);
      if (item.active && item.role !== 'owner' && (user.role === 'owner' || item.role === 'mechanic')) {
        const disable = document.createElement('button'); disable.type = 'button'; disable.className = 'button secondary'; disable.textContent = 'Desativar';
        disable.onclick = async () => { if (!confirm(`Desativar ${item.username}?`)) return; try { await api(`/users/${item.id}/disable`,{method:'POST'}); await refresh(); } catch (error) { message.textContent = error.message; } };
        row.append(disable);
      }
      list.append(row);
    }
  }
  contents.querySelector('form').onsubmit = async event => {
    event.preventDefault(); const form = event.currentTarget; const button = form.querySelector('button'); button.disabled = true; message.textContent = '';
    try { await api('/users',{method:'POST',data:{username:form.username.value.trim(),password:form.password.value,role:form.role.value}}); form.reset(); message.textContent = 'Usuário cadastrado.'; await refresh(); }
    catch (error) { message.textContent = error.message; } finally { button.disabled = false; }
  };
  try { await refresh(); } catch (error) { message.textContent = error.message; }
}

async function candidates(dialog) {
  const content = dialog.querySelector('.candidate-content');
  content.replaceChildren();
  const message = document.createElement('p'); message.setAttribute('role','status'); message.textContent = 'Carregando candidaturas…'; content.append(message);
  try {
    const result = await api('/candidates');
    message.textContent = result.candidates.length ? 'Aprovar uma candidatura não cria uma conta automaticamente.' : 'Ainda não há candidaturas.';
    const list = document.createElement('div'); list.className = 'candidate-list'; content.append(list);
    for (const candidate of result.candidates) {
      const card = document.createElement('article'); card.className = 'candidate-card';
      const title = document.createElement('h3'); title.textContent = candidate.name; card.append(title);
      for (const value of [`ID/passaporte: ${candidate.passport}`, `Discord: ${candidate.discord}`, `Enviada em ${new Date(candidate.created_at).toLocaleString('pt-BR')}`]) {
        const line = document.createElement('p'); line.textContent = value; card.append(line);
      }
      const intro = document.createElement('p'); intro.className = 'candidate-text'; intro.textContent = candidate.introduction; card.append(intro);
      const status = document.createElement('p'); status.textContent = `Situação: ${{pending:'Pendente',approved:'Aprovada',rejected:'Recusada'}[candidate.status]}${candidate.reviewer ? ` · ${candidate.reviewer}` : ''}`; card.append(status);
      if (candidate.status === 'pending') {
        const actions = document.createElement('div'); actions.className = 'candidate-actions';
        for (const [decision, label] of [['approved','Aprovar'],['rejected','Recusar']]) {
          const button = document.createElement('button'); button.type = 'button'; button.className = decision === 'approved' ? 'button' : 'button secondary'; button.textContent = label;
          button.onclick = async () => {
            if (!confirm(`${label} a candidatura de ${candidate.name}?`)) return;
            actions.querySelectorAll('button').forEach(item => { item.disabled = true; });
            try { await api(`/candidates/${candidate.id}/review`,{method:'POST',data:{status:decision}}); await candidates(dialog); }
            catch (error) { message.textContent = error.message; actions.querySelectorAll('button').forEach(item => { item.disabled = false; }); }
          };
          actions.append(button);
        }
        card.append(actions);
      }
      list.append(card);
    }
  } catch (error) { message.textContent = error instanceof TypeError ? 'Não foi possível conectar. Tente novamente.' : error.message; }
}

async function start() {
  if (token) {
    try { user = (await api('/me')).user; }
    catch { token = null; sessionStorage.removeItem(TOKEN_KEY); }
  }
  if (!user) await login();
  await import('./main.js');
  const showCandidateLinks = () => document.querySelectorAll('[data-candidates]').forEach(button => { button.hidden = !['owner','manager'].includes(user.role); });
  showCandidateLinks();
  new MutationObserver(showCandidateLinks).observe(app,{childList:true});
  const dialog = document.createElement('dialog'); dialog.className = 'sheet account-dialog';
  dialog.innerHTML = `<div class="sheet-body"><div class="sheet-head"><h2>Minha conta</h2><button type="button" class="icon-button" aria-label="Fechar">×</button></div><p class="account-identity"></p><div class="account-content"></div><button type="button" class="button secondary sign-out">Sair</button></div>`;
  document.body.append(dialog);
  dialog.querySelector('.account-identity').textContent = `Conectado como ${user.username}`;
  dialog.querySelector('.icon-button').onclick = () => dialog.close();
  dialog.querySelector('.sign-out').onclick = async () => { try { await api('/logout',{method:'POST'}); } catch {} sessionStorage.removeItem(TOKEN_KEY); location.reload(); };
  const candidateDialog = document.createElement('dialog'); candidateDialog.className = 'sheet account-dialog candidates-dialog';
  candidateDialog.innerHTML = `<div class="sheet-body"><div class="sheet-head"><h2>Candidatos</h2><button type="button" class="icon-button" aria-label="Fechar">×</button></div><div class="candidate-content"></div></div>`;
  document.body.append(candidateDialog);
  candidateDialog.querySelector('.icon-button').onclick = () => candidateDialog.close();
  document.addEventListener('click', event => {
    if (event.target.closest('[data-candidates]')) {
      if (!['owner','manager'].includes(user.role)) return;
      const more = document.querySelector('#more'); if (more?.open) more.close();
      candidateDialog.showModal(); candidates(candidateDialog); return;
    }
    if (!event.target.closest('[data-account]')) return;
    const more = document.querySelector('#more');
    if (more?.open) more.close();
    if (['owner','manager'].includes(user.role)) accounts(dialog); else dialog.querySelector('.account-content').replaceChildren();
    dialog.showModal();
  });
}
start();
