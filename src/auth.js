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
  contents.innerHTML = `<h2>Usuários</h2><p>Crie o convite e envie o link para a pessoa definir a própria senha.</p><form id="create-user"><label>Usuário<input name="username" required pattern="[a-z0-9._-]{3,32}" autocomplete="off"></label><label>Perfil<select name="role"><option value="mechanic">Mecânico</option>${user.role === 'owner' ? '<option value="manager">Gerente</option>' : ''}</select></label><button class="button" type="submit">Criar convite</button></form><p class="auth-message" role="status"></p><div class="generated-link"></div><div class="account-list"></div><h3>Recuperações de acesso</h3><div class="reset-list"></div>`;
  const message = contents.querySelector('.auth-message');
  const list = contents.querySelector('.account-list');
  function showLink(raw, type) {
    const url = new URL(location.href); url.hash = `/definir-senha?token=${raw}`;
    const output = contents.querySelector('.generated-link'); output.replaceChildren();
    const label = document.createElement('label'); label.textContent = `Link de ${type} (uso único, válido por 24 horas)`;
    const input = document.createElement('input'); input.value = url.href; input.readOnly = true; input.setAttribute('aria-label',`Link de ${type}`);
    const copy = document.createElement('button'); copy.type = 'button'; copy.className = 'button secondary'; copy.textContent = 'Copiar link';
    copy.onclick = async () => { try { await navigator.clipboard.writeText(input.value); message.textContent = 'Link copiado.'; } catch { input.focus(); input.select(); message.textContent = 'Selecione e copie o link.'; } };
    label.append(input); output.append(label,copy);
    message.textContent = `Link de ${type} criado. Copie e envie à pessoa.`;
  }
  async function refreshResets() {
    const container = contents.querySelector('.reset-list'); container.replaceChildren();
    const {requests} = await api('/password-resets');
    if (!requests.length) { container.textContent = 'Nenhuma recuperação em andamento.'; return; }
    for (const item of requests) {
      const row = document.createElement('div'); row.className = 'account-row';
      const detail = document.createElement('span');
      const closed = ['canceled','completed'].includes(item.status);
      const ready = !closed && (item.status !== 'waiting' || Date.now() >= item.available_at);
      const minutes = Math.max(1, Math.ceil((item.available_at - Date.now()) / 60000));
      const state = item.status === 'canceled' ? 'Recusada ou cancelada' : item.status === 'completed' ? 'Senha alterada' : ready ? 'Link disponível' : `Aguarde ${minutes} min`;
      detail.textContent = `${item.username} · ${state}`; row.append(detail);
      if (ready) {
        const button = document.createElement('button'); button.type = 'button'; button.className = 'button secondary'; button.textContent = 'Gerar link';
        button.onclick = async () => { button.disabled = true; try { const result = await api(`/password-resets/${item.id}/link`,{method:'POST'}); showLink(result.token,'recuperação'); await refreshResets(); } catch (error) { message.textContent = error.message; button.disabled = false; } };
        row.append(button);
      }
      container.append(row);
    }
  }
  async function refresh() {
    list.replaceChildren();
    const result = await api('/users');
    for (const item of result.users) {
      const row = document.createElement('div'); row.className = 'account-row';
      const label = document.createElement('span');
      label.textContent = `${item.username} · ${{owner:'Dono', manager:'Gerente', mechanic:'Mecânico'}[item.role]}${item.pending ? ' · Convite pendente' : item.active ? '' : ' · Desativado'}`;
      row.append(label);
      if (item.active && ((item.role !== 'owner' && (user.role === 'owner' || item.role === 'mechanic')) || (item.role === 'owner' && item.id === user.id))) {
        const reset = document.createElement('button'); reset.type = 'button'; reset.className = 'button secondary'; reset.textContent = 'Recuperar senha';
        reset.onclick = async () => { if (!confirm(`Iniciar recuperação de ${item.username}? O link ficará disponível em 10 minutos ou após confirmação da pessoa.`)) return; try { await api(`/users/${item.id}/reset-request`,{method:'POST'}); message.textContent = 'Solicitação registrada. Aguarde 10 minutos ou a confirmação da pessoa.'; await refreshResets(); } catch (error) { message.textContent = error.message; } };
        const actions = document.createElement('div'); actions.className = 'account-actions'; actions.append(reset);
        if (item.role !== 'owner') {
          const disable = document.createElement('button'); disable.type = 'button'; disable.className = 'button secondary'; disable.textContent = 'Desativar';
          disable.onclick = async () => { if (!confirm(`Desativar ${item.username}?`)) return; try { await api(`/users/${item.id}/disable`,{method:'POST'}); await refresh(); } catch (error) { message.textContent = error.message; } };
          actions.append(disable);
        }
        row.append(actions);
      } else if (item.pending && (user.role === 'owner' || item.role === 'mechanic')) {
        const invite = document.createElement('button'); invite.type = 'button'; invite.className = 'button secondary'; invite.textContent = 'Novo convite';
        invite.onclick = async () => { try { const result = await api(`/users/${item.id}/invite`,{method:'POST'}); showLink(result.token,'convite'); } catch (error) { message.textContent = error.message; } };
        row.append(invite);
      }
      list.append(row);
    }
  }
  contents.querySelector('form').onsubmit = async event => {
    event.preventDefault(); const form = event.currentTarget; const button = form.querySelector('button'); button.disabled = true; message.textContent = '';
    try {
      const result = await api('/users/invite',{method:'POST',data:{username:form.username.value.trim(),role:form.role.value}});
      showLink(result.token,'convite'); form.reset(); await refresh();
    }
    catch (error) { message.textContent = error.message; } finally { button.disabled = false; }
  };
  try { await Promise.all([refresh(),refreshResets()]); } catch (error) { message.textContent = error.message; }
  const timer = setInterval(() => { if (!dialog.open || !contents.isConnected) { clearInterval(timer); return; } refreshResets().catch(() => {}); }, 30000);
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

async function usePasswordLink(raw) {
  app.innerHTML = `<main class="auth-page"><section class="auth-card"><h1>Definir senha</h1><p>Escolha uma senha com pelo menos 12 caracteres.</p><form id="password-link-form"><label>Senha<input name="password" type="password" minlength="12" maxlength="256" autocomplete="new-password" required></label><label>Confirmar senha<input name="confirm" type="password" minlength="12" maxlength="256" autocomplete="new-password" required></label><p class="auth-message" role="status"></p><button class="button" type="submit">Salvar senha</button></form></section></main>`;
  await new Promise(resolve => {
    const form = app.querySelector('form');
    form.onsubmit = async event => {
      event.preventDefault(); const message = form.querySelector('.auth-message');
      if (form.elements.password.value !== form.elements.confirm.value) { message.textContent = 'As senhas não coincidem.'; return; }
      const button = form.querySelector('button'); button.disabled = true; message.textContent = 'Salvando…';
      try {
        await api('/password-link/use',{method:'POST',data:{token:raw,password:form.elements.password.value}});
        form.replaceChildren();
        const done = document.createElement('p'); done.setAttribute('role','status'); done.textContent = 'Senha definida. Entre com seu usuário e sua nova senha.'; form.append(done);
        const back = document.createElement('button'); back.type = 'button'; back.className = 'button secondary'; back.textContent = 'Ir para login'; back.onclick = resolve; form.append(back);
      } catch (error) { message.textContent = error instanceof TypeError ? 'Não foi possível conectar. Tente novamente.' : error.message; button.disabled = false; }
    };
  });
}

function watchPasswordResets() {
  let lastShown = null, current = null, checking = false;
  const openButton = document.querySelector('[data-show-security]');
  const dialog = document.createElement('dialog'); dialog.className = 'sheet account-dialog security-dialog';
  dialog.innerHTML = `<div class="sheet-body"><div class="sheet-head"><h2>Recuperação de acesso</h2></div><p class="security-description"></p><p class="auth-message" role="status"></p><div class="candidate-actions"><button type="button" class="button" data-decision="confirm">Confirmar solicitação</button><button type="button" class="button secondary" data-decision="reject">Não solicitei</button><button type="button" class="button secondary" data-close-security>Ver depois</button></div></div>`;
  document.body.append(dialog);
  dialog.querySelector('[data-close-security]').onclick = () => dialog.close();
  dialog.querySelectorAll('[data-decision]').forEach(button => button.onclick = async () => {
    if (!current) return;
    const message = dialog.querySelector('.auth-message'); button.disabled = true;
    try {
      await api(`/password-resets/${current.id}/response`,{method:'POST',data:{decision:button.dataset.decision}});
      message.textContent = button.dataset.decision === 'reject' ? 'Solicitação cancelada.' : 'Solicitação confirmada.';
      dialog.close(); current = null; openButton.hidden = true;
    } catch (error) { message.textContent = error.message; }
    finally { button.disabled = false; }
  });
  openButton.onclick = () => { document.querySelector('.account-dialog:not(.security-dialog):not(.candidates-dialog)')?.close(); if (current && !dialog.open) dialog.showModal(); };
  async function check() {
    if (checking) return;
    checking = true;
    try {
      const result = await api('/password-resets/mine'); current = result.request;
      openButton.hidden = !current;
      if (!current) { lastShown = null; return; }
      const description = dialog.querySelector('.security-description');
      description.textContent = current.status === 'issued'
        ? 'A gerência liberou um link para recuperar seu acesso. Se você não pediu, recuse agora para invalidá-lo antes do uso.'
        : 'A gerência iniciou a recuperação da sua senha. Se você não pediu, recuse agora. Se confirmar, o link será liberado; sem resposta, será liberado após 10 minutos.';
      dialog.querySelector('[data-decision=confirm]').hidden = current.status !== 'waiting';
      if (current.id === lastShown) return;
      lastShown = current.id;
      if (!dialog.open) dialog.showModal();
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted' && 'serviceWorker' in navigator) navigator.serviceWorker.ready.then(registration => registration.showNotification('Recuperação de acesso', {body:'Abra o app para confirmar ou recusar a solicitação.',tag:`password-reset-${current.id}`})).catch(() => {});
    } catch {} finally { checking = false; }
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
  setInterval(check, 30000);
  check();
}

async function start() {
  if (location.hash.startsWith('#/definir-senha?')) {
    const raw = new URLSearchParams(location.hash.split('?')[1]).get('token');
    history.replaceState(null, '', location.pathname + location.search);
    if (raw && /^[a-f0-9]{64}$/.test(raw)) { await usePasswordLink(raw); token = null; sessionStorage.removeItem(TOKEN_KEY); }
  }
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
  dialog.innerHTML = `<div class="sheet-body"><div class="sheet-head"><h2>Minha conta</h2><button type="button" class="icon-button" aria-label="Fechar">×</button></div><p class="account-identity"></p><button type="button" class="button secondary" data-show-security hidden>Ver alerta de recuperação</button><div class="account-content"></div><button type="button" class="button secondary sign-out">Sair</button></div>`;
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
  watchPasswordResets();
}
window.addEventListener('hashchange', () => { if (location.hash.startsWith('#/definir-senha?')) location.reload(); });
start();
