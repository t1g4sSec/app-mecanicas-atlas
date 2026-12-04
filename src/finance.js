import {ApiError, createApiClient, newOperationKey} from './api.js';
import {mountBonus} from './bonus.js';
const api = createApiClient({getToken:() => sessionStorage.getItem('atlas-session')});
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money = cents => `$ ${(cents / 100).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})}`;
function decimalToHundredths(input) {
  if (!/^\d+(?:[,.]\d{1,2})?$/.test(input.trim())) return NaN;
  const [whole, fraction = ''] = input.trim().replace(',','.').split('.');
  const amount = Number(whole) * 100 + Number(fraction.padEnd(2,'0'));
  return Number.isSafeInteger(amount) ? amount : NaN;
}

export function mountFinance(root) {
  let current = 0, tab = 'in', entries = null, washes = [], forecasts = [], actor = null, pending = null, sending = false;
  root.innerHTML = `<section class="card"><h2>Baú mecânica</h2><div id="finance-balances" aria-live="polite">Carregando saldos…</div><button class="button secondary" type="button" id="finance-refresh">Atualizar</button><p id="finance-status" role="status"></p><div id="finance-pending" hidden><p>Há uma operação com resultado incerto. Consulte ou repita com a mesma chave.</p><button class="button secondary" id="finance-check" type="button">Consultar resultado</button> <button class="button secondary" id="finance-retry" type="button">Repetir operação</button></div></section><section id="finance-admin" hidden><section class="card"><h2>Nova entrada ou saída</h2><form id="finance-entry"><div class="field"><label for="finance-direction">Movimento</label><select id="finance-direction"><option value="in">Entrada</option><option value="out">Saída</option></select></div><div class="field"><label for="finance-type">Dinheiro</label><select id="finance-type"><option value="clean">Limpo</option><option value="dirty">Sujo</option></select></div><div class="field"><label for="finance-amount">Valor</label><input id="finance-amount" inputmode="decimal" required placeholder="0,00"></div><div class="field"><label for="finance-title">Título</label><input id="finance-title" maxlength="200" required placeholder="Ex.: doação ou empréstimo"></div><div class="field"><label for="finance-category">Categoria</label><input id="finance-category" maxlength="64" required placeholder="Ex.: doação, empréstimo, ajuste"></div><button class="button" type="submit">Revisar lançamento</button></form></section><section class="card"><h2>Lavar dinheiro</h2><form id="finance-wash"><div class="field"><label for="wash-amount">Valor sujo</label><input id="wash-amount" inputmode="decimal" required placeholder="0,00"></div><div class="field"><label for="wash-rate">Taxa negociada (%)</label><input id="wash-rate" inputmode="decimal" value="25" required></div><div class="field"><label for="wash-title">Título</label><input id="wash-title" maxlength="200" required placeholder="Ex.: lavagem com parceiro"></div><p id="wash-preview" aria-live="polite"></p><button class="button" type="submit">Revisar lavagem</button></form></section><section class="card"><div class="tabs" role="tablist" aria-label="Financeiro"><button type="button" data-finance-tab="in" role="tab">Entrada</button><button type="button" data-finance-tab="out" role="tab">Saída</button><button type="button" data-finance-tab="forecast" role="tab">Previsto</button></div><div id="finance-list"></div></section></section>`;
  const status = root.querySelector('#finance-status'), balances = root.querySelector('#finance-balances'), admin = root.querySelector('#finance-admin'), list = root.querySelector('#finance-list'), pendingBox = root.querySelector('#finance-pending'), entryForm = root.querySelector('#finance-entry'), washForm = root.querySelector('#finance-wash');
  admin.insertAdjacentHTML('beforeend','<div id="bonus-root"></div>');
  const pendingKey = () => `atlas-finance-pending-${actor.id}`;
  function render() {
    pendingBox.hidden = !pending;
    root.querySelectorAll('[data-finance-tab]').forEach(button => button.setAttribute('aria-selected', String(button.dataset.financeTab === tab)));
    if (!entries) return;
    if (tab === 'forecast') {
      const open = forecasts.filter(forecast => forecast.remaining_cents > 0);
      list.innerHTML = open.length ? ['in','out'].map(direction => `<h3>${direction === 'in' ? 'A receber' : 'A pagar'}</h3>${open.filter(forecast => forecast.direction === direction).map(forecast => `<article class="card"><strong>${esc(forecast.description)}</strong><div>Falta ${money(forecast.remaining_cents)} ${forecast.loan_alternative ? `limpos ou ${money(Math.round(forecast.remaining_cents * 1.25))} sujos` : `· ${forecast.money_type === 'clean' ? 'limpo' : 'sujo'}`}</div><small>${forecast.loan_borrowed ? 'Próximos juros' : 'Vencimento'}: ${esc(new Date(forecast.due_at).toLocaleDateString('pt-BR'))} · ${esc(forecast.actor_name)}</small></article>`).join('') || '<p>Nenhum valor pendente.</p>'}`).join('') : '<p>Nenhum valor previsto pendente.</p>';
      return;
    }
    const filtered = entries.filter(entry => entry.direction === tab);
    list.innerHTML = filtered.length ? filtered.map(entry => {
      const wash = entry.source_type === 'washing' ? washes.find(item => item.id === entry.source_id) : null;
      const detail = wash ? `<div>Lavagem: ${money(wash.dirty_cents)} sujos · taxa ${(wash.fee_basis_points/100).toLocaleString('pt-BR')}% (${money(wash.fee_cents)}) · ${money(wash.clean_cents)} limpos</div>` : '';
      return `<article class="card"><strong>${esc(entry.description)}</strong><div>${money(entry.amount_cents)} · ${entry.money_type === 'clean' ? 'limpo' : 'sujo'}</div><small>${esc(entry.category)} · ${esc(entry.actor_name)} · ${esc(new Date(entry.created_at).toLocaleString('pt-BR'))}</small>${detail}</article>`;
    }).join('') : '<p>Nenhum lançamento registrado.</p>';
  }
  async function refresh() {
    const generation = ++current; status.textContent = 'Atualizando…';
    try {
      const data = await api('/finance'); if (generation !== current || !root.isConnected) return;
      balances.innerHTML = `<p>Dinheiro limpo: <strong>${money(data.balances.clean)}</strong></p><p>Dinheiro sujo: <strong>${money(data.balances.dirty)}</strong></p>`;
      entries = data.entries || null; washes = data.washes || []; forecasts = data.forecasts || [];
      let loanError = false;
      if (entries) {
        try {
          const loans = await api('/loans');
          if (generation !== current || !root.isConnected) return;
          forecasts = forecasts.concat((loans.contracts || []).filter(c => c.balanceCents > 0).map(c => ({direction:c.kind === 'given' ? 'in' : 'out',remaining_cents:c.kind === 'given' ? c.shopRemainingCents : c.balanceCents,description:`Empréstimo${c.kind === 'given' ? ' (parte do baú)' : ''}: ${c.client_name || c.creditor_name}`,due_at:c.kind === 'given' ? c.due_at : c.nextInterestAt,actor_name:c.actor_name,loan_alternative:true,loan_borrowed:c.kind === 'borrowed'})));
        } catch { loanError = true; }
      }
      if (generation !== current || !root.isConnected) return;
      admin.hidden = !entries; render(); status.textContent = loanError ? 'Não foi possível carregar os empréstimos previstos.' : '';
    } catch { if (generation === current && root.isConnected) status.textContent = 'Não foi possível consultar o financeiro. Confira a conexão e tente novamente.'; }
  }
  function clearPending() { localStorage.removeItem(pendingKey()); pending = null; render(); }
  async function send() {
    if (!pending || sending) return;
    sending = true; status.textContent = 'Enviando…';
    try { const path = pending.path; await api(path,{method:'POST',data:pending.data,operationKey:pending.key}); clearPending(); if (path === '/finance/entries') entryForm.reset(); else { washForm.reset(); preview(); } await refresh(); status.textContent = 'Operação confirmada.'; }
    catch (error) {
      if (error instanceof ApiError && error.status >= 400 && error.status < 500 && ![408,429].includes(error.status)) { clearPending(); status.textContent = error.message; }
      else status.textContent = 'Resultado incerto. Consulte ou repita a operação com a mesma chave.';
    } finally { sending = false; }
  }
  function start(path, data) {
    if (pending || sending) { status.textContent = 'Resolva a operação pendente antes de iniciar outra.'; return; }
    pending = {path,data,key:newOperationKey()};
    try { localStorage.setItem(pendingKey(),JSON.stringify(pending)); }
    catch { pending = null; status.textContent = 'Não foi possível guardar a operação para recuperação. Nada foi enviado.'; return; }
    render(); send();
  }
  entryForm.onsubmit = event => {
    event.preventDefault();
    const direction = root.querySelector('#finance-direction').value, money_type = root.querySelector('#finance-type').value, amount_cents = decimalToHundredths(root.querySelector('#finance-amount').value), description = root.querySelector('#finance-title').value.trim(), category = root.querySelector('#finance-category').value.trim();
    if (!(amount_cents > 0 && amount_cents <= 100000000000) || !description || !category) { status.textContent = 'Confira o valor, o título e a categoria.'; return; }
    if (confirm(`${direction === 'in' ? 'Entrada' : 'Saída'} de ${money(amount_cents)} ${money_type === 'clean' ? 'limpos' : 'sujos'} no Baú mecânica. Título: ${description}. Categoria: ${category}. Confirmar?`)) start('/finance/entries',{direction,money_type,amount_cents,description,category});
  };
  function washValues() {
    const amount = decimalToHundredths(root.querySelector('#wash-amount').value), rate = decimalToHundredths(root.querySelector('#wash-rate').value);
    if (!(amount > 0 && amount <= 100000000000) || !(rate >= 0 && rate <= 2500)) return null;
    const fee = Math.round(amount * rate / 10000); return {amount,rate,fee,net:amount-fee};
  }
  const preview = () => {const quote = washValues(); root.querySelector('#wash-preview').textContent = quote ? `${money(quote.amount)} sujos − ${money(quote.fee)} de taxa = ${money(quote.net)} limpos` : 'Informe o valor e uma taxa de 0% a 25%.';};
  washForm.addEventListener('input',preview); preview();
  washForm.onsubmit = event => {
    event.preventDefault(); const quote = washValues(), description = root.querySelector('#wash-title').value.trim();
    if (!quote || quote.net < 1 || !description) { status.textContent = 'Confira valor, taxa e título da lavagem.'; return; }
    if (confirm(`Lavagem: saem ${money(quote.amount)} sujos, taxa de ${(quote.rate/100).toLocaleString('pt-BR')}% (${money(quote.fee)}), entram ${money(quote.net)} limpos. Título: ${description}. Confirmar?`)) start('/finance/washes',{amount_cents:quote.amount,fee_basis_points:quote.rate,description});
  };
  root.querySelector('#finance-refresh').onclick = refresh;
  root.querySelector('#finance-retry').onclick = send;
  root.querySelector('#finance-check').onclick = async () => {
    if (!pending || sending) return; sending = true;
    try { await api(`/operations/${pending.key}`); clearPending(); await refresh(); status.textContent = 'Operação confirmada.'; }
    catch (error) { status.textContent = error instanceof ApiError && error.status === 404 ? 'Operação ainda não encontrada. Consulte novamente ou repita com a mesma chave.' : 'Não foi possível consultar. Tente novamente.'; }
    finally { sending = false; }
  };
  root.querySelectorAll('[data-finance-tab]').forEach(button => { button.onclick = () => {tab = button.dataset.financeTab; render();}; });
  api('/me').then(result => {
    if (!root.isConnected) return; actor = result.user;
    if (['owner','manager'].includes(actor.role)) mountBonus(root.querySelector('#bonus-root'), actor, refresh);
    try { pending = JSON.parse(localStorage.getItem(pendingKey()) || 'null'); } catch { status.textContent = 'Não foi possível ler a operação pendente.'; return; }
    refresh();
  }).catch(() => { status.textContent = 'Não foi possível verificar sua sessão.'; });
}
