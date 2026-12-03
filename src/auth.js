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
  app.innerHTML = `<main class="auth-page"><section class="auth-card"><img src="./logo.webp" alt="Mecânica Atlas" class="auth-logo"><h1>Acessar a mecânica</h1><p>Entre com seu usuário e sua senha.</p><form id="login-form"><label>Usuário<input name="username" required autocomplete="username" autocapitalize="none" maxlength="32"></label><label>Senha<input name="password" type="password" required autocomplete="current-password" maxlength="256"></label><p class="auth-message" role="status"></p><button class="button" type="submit">Entrar</button></form></section></main>`;
  return new Promise(resolve => {
    const form = app.querySelector('form');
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

async function start() {
  if (token) {
    try { user = (await api('/me')).user; }
    catch { token = null; sessionStorage.removeItem(TOKEN_KEY); }
  }
  if (!user) await login();
  await import('./main.js');
  const control = document.createElement('div'); control.className = 'auth-control';
  const account = document.createElement('button'); account.type = 'button'; account.className = 'button secondary'; account.textContent = user.username;
  control.append(account); document.body.append(control);
  const dialog = document.createElement('dialog'); dialog.className = 'sheet account-dialog';
  dialog.innerHTML = `<div class="sheet-body"><div class="sheet-head"><h2>Minha conta</h2><button type="button" class="icon-button" aria-label="Fechar">×</button></div><div class="account-content"></div><button type="button" class="button secondary sign-out">Sair</button></div>`;
  document.body.append(dialog);
  dialog.querySelector('.icon-button').onclick = () => dialog.close();
  dialog.querySelector('.sign-out').onclick = async () => { try { await api('/logout',{method:'POST'}); } catch {} sessionStorage.removeItem(TOKEN_KEY); location.reload(); };
  account.onclick = () => { if (['owner','manager'].includes(user.role)) accounts(dialog); else dialog.querySelector('.account-content').textContent = `Conectado como ${user.username}.`; dialog.showModal(); };
}
start();
