import {ApiError, createApiClient, newOperationKey} from './api.js';
import {weapons, money, mixedPayment} from './data.js';
const api = createApiClient({getToken:() => sessionStorage.getItem('atlas-session')});
const ids = ['makarov','m9','revolver','pistol45','mp5'];
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cash = cents => money(cents/100);
export function mountWeapons(root) {
  let actor, pending, stock = [], busy = false;
  root.innerHTML = '<section class="card"><h2>Estoque compartilhado</h2><div id="weapon-stock">Carregando…</div><button type="button" class="button secondary" id="weapon-refresh">Atualizar</button></section><section class="card"><h2>Confirmar negociação</h2><p>Informe acima os valores limpo e sujo efetivamente pagos. A compra usa o dinheiro do baú; a venda registra o retorno ao baú e o repasse ao mecânico.</p><button type="button" class="button" id="weapon-confirm">Revisar e confirmar</button><p id="weapon-status" role="status"></p><div id="weapon-pending" hidden><p>Resultado incerto: consulte ou repita com a mesma chave.</p><button type="button" class="button secondary" id="weapon-check">Consultar</button> <button type="button" class="button secondary" id="weapon-retry">Repetir</button></div></section><section class="card"><h2>Histórico de negociações</h2><div id="weapon-history">Carregando…</div></section>';
  const status = root.querySelector('#weapon-status'), pendingBox = root.querySelector('#weapon-pending');
  const storageKey = () => `atlas-weapons-pending-${actor.id}`;
  function showPending() { pendingBox.hidden = !pending; root.querySelector('#weapon-confirm').disabled = Boolean(pending); }
  async function refresh() {
    try {
      const data = await api('/weapons'); if (!root.isConnected) return;
      stock = data.stock;
      root.querySelector('#weapon-stock').innerHTML = weapons.map((weapon,i) => `<p>${esc(weapon.name)}: <strong>${data.stock.find(s => s.weapon_id === ids[i])?.quantity || 0}</strong> · média de compra: ${data.stock.find(s => s.weapon_id === ids[i])?.average_cents ? cash(data.stock.find(s => s.weapon_id === ids[i]).average_cents) : '—'}</p>`).join('');
      root.querySelector('#weapon-history').innerHTML = data.history.length ? data.history.map(deal => {
        const items = data.movements.filter(m => m.deal_id === deal.id).map(m => `${esc(weapons[ids.indexOf(m.weapon_id)]?.name || m.weapon_id)} × ${Math.abs(m.quantity)} (${cash(m.unit_price_cents)} cada)`).join(', ');
        return `<article class="card"><strong>${deal.kind === 'buy' ? 'Compra' : 'Venda'} · ${cash(deal.total_cents)} limpos</strong><p>${items}</p><p>Pagamento: ${cash(deal.clean_cents)} limpos e ${cash(deal.dirty_cents)} sujos</p>${deal.kind === 'sell' ? `<p>Referência ${cash(deal.reference_cents)} · oficina ${cash(deal.shop_share_cents)} · mecânico ${cash(deal.worker_share_cents)} (valores equivalentes em limpo)</p>` : ''}<small>${esc(deal.actor_name)} · ${esc(new Date(deal.created_at).toLocaleString('pt-BR'))}</small></article>`;
      }).join('') : '<p>Nenhuma negociação registrada.</p>';
    } catch { status.textContent = 'Não foi possível consultar o estoque. Tente novamente.'; }
  }
  function clear() { localStorage.removeItem(storageKey()); pending = null; showPending(); }
  async function send() {
    if (!pending || busy) return; busy = true; status.textContent = 'Enviando…';
    try { await api('/weapons',{method:'POST',data:pending.data,operationKey:pending.key}); clear(); await refresh(); status.textContent = 'Negociação confirmada.'; }
    catch (error) {
      if (error instanceof ApiError && error.status >= 400 && error.status < 500 && ![408,429].includes(error.status)) { clear(); await refresh(); status.textContent = error.message; }
      else status.textContent = 'Resultado incerto. Consulte ou repita a operação com a mesma chave.';
    } finally { busy = false; }
  }
  root.querySelector('#weapon-confirm').onclick = () => {
    if (!actor || pending || busy) return;
    const kind = document.querySelector('[name="weapon-mode"]:checked').value;
    const quantities = [...document.querySelectorAll('[data-weapon-quantity]')].map(el => el.value === '' ? NaN : Number(el.value));
    const items = weapons.flatMap((weapon,i) => quantities[i] > 0 ? [{id:ids[i],quantity:quantities[i],unit_price_cents:Math.round(Number(document.querySelector(`[data-weapon-unit="${i}"]`).value)*100)}] : []);
    const total = items.reduce((sum,i) => sum+i.quantity*i.unit_price_cents,0), count = quantities.reduce((a,b) => a+b,0);
    const parse = id => { const value = document.querySelector(id).value; return value === '' ? 0 : /^\d+(?:\.\d{1,2})?$/.test(value) ? Math.round(Number(value)*100) : NaN; };
    const clean = parse('#paid-clean'), dirty = parse('#paid-dirty');
    if (!quantities.every(q => Number.isInteger(q) && q >= 0) || !count || count > 20 || ![clean,dirty].every(Number.isSafeInteger)) { status.textContent = 'Confira as quantidades e os valores pagos.'; return; }
    if (items.some(item => !Number.isSafeInteger(item.unit_price_cents) || item.unit_price_cents < 1 || (kind === 'sell' && (!stock.find(s => s.weapon_id === item.id)?.average_cents || item.unit_price_cents < stock.find(s => s.weapon_id === item.id).average_cents)))) { status.textContent = 'Informe preços válidos; vendas não podem ficar abaixo da média de compra.'; return; }
    const payment = mixedPayment(total,clean,dirty);
    if (payment.overpaid || payment.remainingClean || payment.remainingDirty) { status.textContent = 'Preencha o pagamento completo sem exceder o total.'; return; }
    const reference = items.reduce((sum,item) => sum+item.quantity*(stock.find(s => s.weapon_id === item.id)?.average_cents || 0),0), profit = total-reference, worker = Math.round(profit*.9), shop = profit-worker;
    const description = items.map(item => `${weapons[ids.indexOf(item.id)].name} × ${item.quantity} a ${cash(item.unit_price_cents)}`).join('\n');
    const cashClean = Math.round(clean*(reference+shop)/total), cashDirty = Math.round(dirty*(reference+shop)/total);
    const split = kind === 'sell' ? `\nReferência: ${cash(reference)}; oficina: ${cash(shop)}; mecânico: ${cash(worker)} (equivalentes em limpo).\nBaú recebe ${cash(cashClean)} limpos e ${cash(cashDirty)} sujos.\nMecânico recebe ${cash(clean-cashClean)} limpos e ${cash(dirty-cashDirty)} sujos.` : '';
    if (!confirm(`${kind === 'buy' ? 'Compra' : 'Venda'} de armas:\n${description}\nTotal: ${cash(total)} limpos ou equivalente.\nPagamento: ${cash(clean)} limpos e ${cash(dirty)} sujos.${split}\nConfirmar?`)) return;
    pending = {key:newOperationKey(),data:{kind,items:items.map(({id,quantity,unit_price_cents}) => ({id,quantity,unit_price_cents})),clean_cents:clean,dirty_cents:dirty}};
    try { localStorage.setItem(storageKey(),JSON.stringify(pending)); } catch { pending = null; status.textContent = 'Não foi possível guardar a operação para recuperação. Nada foi enviado.'; return; }
    showPending(); send();
  };
  root.querySelector('#weapon-refresh').onclick = refresh;
  root.querySelector('#weapon-retry').onclick = send;
  root.querySelector('#weapon-check').onclick = async () => {
    if (!pending || busy) return; busy = true;
    try { await api(`/operations/${pending.key}`); clear(); await refresh(); status.textContent = 'Negociação confirmada.'; }
    catch(error) { status.textContent = error instanceof ApiError && error.status === 404 ? 'Operação ainda não encontrada. Consulte novamente ou repita com a mesma chave.' : 'Não foi possível consultar.'; }
    finally { busy = false; }
  };
  api('/me').then(result => { if (!root.isConnected) return; actor = result.user; try { pending = JSON.parse(localStorage.getItem(storageKey()) || 'null'); } catch { status.textContent = 'Não foi possível ler a operação pendente.'; return; } showPending(); refresh(); }).catch(() => { status.textContent = 'Não foi possível verificar sua sessão.'; });
}
