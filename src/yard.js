import {ApiError, createApiClient, newOperationKey} from './api.js';

const api = createApiClient({getToken: () => sessionStorage.getItem('atlas-session')});
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const currency = cents => `$ ${Number(cents / 100).toLocaleString('pt-BR', {minimumFractionDigits:2, maximumFractionDigits:2})}`;

export function mountYard(root) {
  let active = true, items = [], users = [], serverTime = 0, timestamp = 0, pending = null, actor = null, sending = false, generation = 0;
  const notified = new Set();
  root.innerHTML = `<section class="card"><h2>Registrar recolhimento</h2><p>Os 30 minutos começam no registro confirmado pelo servidor.</p><form id="yard-form"><div class="field"><label for="yard-vehicle">Veículo</label><input id="yard-vehicle" maxlength="100" required></div><div class="field"><label for="yard-owner">Proprietário</label><input id="yard-owner" maxlength="100" required></div><div class="field"><label for="yard-tow">Quem rebocou</label><select id="yard-tow" required><option value="">Selecione</option></select></div><button class="button" type="submit">Registrar veículo</button></form></section><div class="patio-head"><h2>Pátio e histórico</h2><button class="button secondary" type="button" id="yard-refresh">Atualizar</button></div><button class="button secondary" id="yard-notifications" type="button">Ativar avisos</button><p>Os avisos funcionam enquanto esta tela estiver aberta.</p><p id="yard-status" role="status"></p><div id="yard-pending" hidden><p>Há uma operação com resultado incerto. Consulte o resultado ou repita a mesma operação.</p><button class="button secondary" id="yard-check" type="button">Consultar resultado</button> <button class="button secondary" id="yard-retry" type="button">Repetir operação</button></div><div id="yard-list" class="patio-list"></div>`;
  const status = root.querySelector('#yard-status'), list = root.querySelector('#yard-list'), form = root.querySelector('#yard-form'), select = root.querySelector('#yard-tow'), pendingBox = root.querySelector('#yard-pending');
  const pendingKey = () => `atlas-yard-pending-${actor.id}`;
  function render() {
    pendingBox.hidden = !pending;
    const now = serverTime + performance.now() - timestamp;
    list.innerHTML = items.length ? items.map(item => {
      const remaining = Math.max(0, Math.ceil((item.registered_at + 1800000 - now)/1000));
      const result = item.kind ? `<p>${item.kind === 'pickup' ? 'Retirada paga' : 'Desmanche'} por ${esc(item.outcome_actor_name)} em ${esc(new Date(item.occurred_at).toLocaleString('pt-BR'))}<br>Total: ${currency(item.amount_cents)} · Responsável: ${currency(item.action_share_cents)} · Reboque: ${currency(item.tow_share_cents)}</p>` : `<p>${remaining ? `Aguarde ${Math.floor(remaining/60)}:${String(remaining%60).padStart(2,'0')} para desmanche` : 'Prazo de desmanche concluído'}</p><div class="patio-item-footer"><button class="button secondary" type="button" data-kind="pickup" data-id="${esc(item.id)}">Retirada paga</button><button class="button secondary" type="button" data-kind="dismantle" data-id="${esc(item.id)}" ${remaining ? 'disabled' : ''}>Desmanche</button></div>`;
      return `<article class="card patio-item"><strong>${esc(item.vehicle)}</strong><div>Proprietário: ${esc(item.owner_name)}</div><div>Reboque: ${esc(item.tow_name)}</div><small>Registrado por ${esc(item.registrar_name)} em ${esc(new Date(item.registered_at).toLocaleString('pt-BR'))}</small>${result}</article>`;
    }).join('') : '<p class="patio-empty">Nenhum veículo registrado.</p>';
  }
  async function refresh() {
    const current = ++generation;
    status.textContent = 'Atualizando pátio…';
    try {
      const [yard, team] = await Promise.all([api('/yard'), api('/yard/users')]);
      if (!active || current !== generation) return;
      items = yard.vehicles; users = team.users; serverTime = yard.server_time; timestamp = performance.now();
      const selected = select.value;
      select.innerHTML = '<option value="">Selecione</option>' + users.map(u => `<option value="${esc(u.id)}">${esc(u.username)}</option>`).join('');
      select.value = selected; render();
      try { localStorage.removeItem('atlas-patio-v1'); status.textContent = ''; }
      catch { status.textContent = 'Não foi possível limpar os registros antigos deste dispositivo.'; }
    } catch { if (active && current === generation) status.textContent = 'Não foi possível carregar o pátio. Verifique a conexão e tente atualizar.'; }
  }
  function clearPending() { localStorage.removeItem(pendingKey()); pending = null; render(); }
  async function send() {
    if (!pending || sending) return;
    sending = true; status.textContent = 'Enviando…';
    try {
      await api(pending.path, {method:'POST',data:pending.data,operationKey:pending.key});
      clearPending(); await refresh(); if (active) status.textContent = 'Operação confirmada.';
    } catch (error) {
      if (error instanceof ApiError && error.status >= 400 && error.status < 500 && ![408,429].includes(error.status)) { clearPending(); status.textContent = error.message; }
      else status.textContent = 'Resultado incerto. Consulte ou repita a operação com a mesma chave.';
    } finally { sending = false; }
  }
  async function start(path, data) {
    if (pending || sending) { status.textContent = 'Resolva primeiro a operação pendente.'; return; }
    pending = {path, data, key:newOperationKey()};
    try { localStorage.setItem(pendingKey(), JSON.stringify(pending)); }
    catch { pending = null; status.textContent = 'Não foi possível guardar a operação para recuperação. Nenhuma alteração foi enviada.'; return; }
    render(); await send();
  }
  form.addEventListener('submit', e => {
    e.preventDefault();
    const data = {vehicle:root.querySelector('#yard-vehicle').value.trim(), owner:root.querySelector('#yard-owner').value.trim(), collected_by:select.value};
    if (!data.vehicle || !data.owner || !data.collected_by) return;
    const name = users.find(u => u.id === data.collected_by)?.username;
    if (confirm(`Registrar ${data.vehicle}, proprietário ${data.owner}, rebocado por ${name}?`)) start('/yard', data);
  });
  list.addEventListener('click', e => {
    const button = e.target.closest('[data-kind]'); if (!button) return;
    const item = items.find(v => v.id === button.dataset.id); if (!item) return;
    const kind = button.dataset.kind; let amount = 1000000;
    if (kind === 'dismantle') {
      const input = prompt('Informe o valor total recebido no desmanche (ex.: 10000,00):'); if (input === null) return;
      if (!/^\d+(?:[,.]\d{1,2})?$/.test(input.trim())) { status.textContent = 'Informe um valor válido.'; return; }
      const [whole, fraction = ''] = input.trim().replace(',', '.').split('.'); amount = Number(whole)*100 + Number(fraction.padEnd(2,'0'));
      if (!Number.isSafeInteger(amount) || amount < 1 || amount > 100000000000) { status.textContent = 'Informe um valor válido.'; return; }
    }
    const share = Math.round(amount * .3);
    const split = item.collected_by === actor.id ? `você recebe ${currency(amount)} no total (${currency(share)} pela ${kind === 'pickup' ? 'entrega' : 'desmanche'} e ${currency(amount-share)} pelo reboque)` : `você recebe ${currency(share)} e ${item.tow_name} recebe ${currency(amount-share)}`;
    if (confirm(`${kind === 'pickup' ? 'Retirada' : 'Desmanche'} de ${item.vehicle}: total ${currency(amount)}; ${split}. Confirmar?`)) start(`/yard/${item.id}/outcome`, {kind, ...(kind === 'dismantle' ? {amount_cents:amount} : {})});
  });
  root.querySelector('#yard-refresh').onclick = refresh;
  const notifications = root.querySelector('#yard-notifications');
  if (!('Notification' in window)) notifications.hidden = true;
  else {
    notifications.hidden = Notification.permission !== 'default';
    notifications.onclick = async () => { try { await Notification.requestPermission(); } catch {} notifications.hidden = Notification.permission !== 'default'; };
  }
  const onVisible = () => { if (active && !document.hidden) refresh(); };
  document.addEventListener('visibilitychange', onVisible);
  root.querySelector('#yard-retry').onclick = send;
  root.querySelector('#yard-check').onclick = async () => {
    if (!pending || sending) return;
    sending = true;
    try { await api(`/operations/${pending.key}`); clearPending(); await refresh(); status.textContent = 'Operação confirmada.'; }
    catch (error) { status.textContent = error instanceof ApiError && error.status === 404 ? 'Operação ainda não encontrada. Consulte novamente ou repita com a mesma chave.' : 'Não foi possível consultar. Tente novamente.'; }
    finally { sending = false; }
  };
  api('/me').then(result => {
    if (!active) return;
    actor = result.user;
    try { pending = JSON.parse(localStorage.getItem(pendingKey()) || 'null'); } catch { status.textContent = 'Não foi possível ler a operação pendente.'; return; }
    refresh();
  }).catch(() => { status.textContent = 'Não foi possível verificar sua sessão.'; });
  const timer = setInterval(() => {
    if (!root.isConnected) { active = false; generation++; document.removeEventListener('visibilitychange', onVisible); clearInterval(timer); return; }
    if (!serverTime) return;
    const now = serverTime + performance.now() - timestamp;
    for (const item of items) {
      if (!item.kind && item.registered_at + 1800000 <= now && !notified.has(item.id) && 'Notification' in window && Notification.permission === 'granted') {
        notified.add(item.id);
        try { new Notification('Prazo do pátio concluído', {body:`${item.vehicle} · ${item.owner_name}: prazo de desmanche concluído.`, tag:`yard-${item.id}`}); } catch {}
      }
    }
    if (!list.contains(document.activeElement)) render();
  }, 1000);
}
