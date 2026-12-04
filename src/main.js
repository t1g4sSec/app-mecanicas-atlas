import {getCurrentUser, refreshCurrentUser} from './auth.js';
import {mountFinance} from './finance.js';
import {mountYard} from './yard.js';
import {mountWeapons} from './weapons.js';
import {mountLoans} from './loans.js';
import {customizations, futureCustomizations, legalItems, customizationQuote} from './customizations.js';
import { rules, weapons, vehicles, modules, money, repair, loan, tow, dirtyPrice, mixedPayment } from './data.js';
import { icon } from './icons.js';
const app = document.querySelector('#app');
const state = { tab: 'patio' };
let installPrompt = null;
const isInstalled = () =>
  window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS =
  /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const installControl = () =>
  `<div class="install-control" hidden><button class="install-button" type="button">${icon('download')} Instalar aplicativo</button><p class="install-help" hidden>No Safari, toque em Compartilhar e depois em Adicionar à Tela de Início.</p></div>`;
function updateInstallControls() {
  document.querySelectorAll('.install-control').forEach((control) => {
    control.hidden = isInstalled() || (!installPrompt && !isIOS);
    control.querySelector('.install-help').hidden = true;
  });
}
async function installApp() {
  if (isInstalled()) return;
  if (installPrompt) {
    const prompt = installPrompt;
    installPrompt = null;
    updateInstallControls();
    try {
      await prompt.prompt();
      await prompt.userChoice;
    } catch {}
  } else if (isIOS) {
    document.querySelectorAll('.install-help').forEach((help) => (help.hidden = false));
  }
}
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  installPrompt = event;
  updateInstallControls();
});
window.addEventListener('appinstalled', () => {
  installPrompt = null;
  updateInstallControls();
});
window.matchMedia('(display-mode: standalone)').addEventListener?.('change', updateInstallControls);
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
let roleVerified = true, navigationGeneration = 0;
const allowed = item => Boolean(item) && !((getCurrentUser()?.role === 'assistant' || !roleVerified) && (item.illegal || item.id === 'ilegal'));
const current = () => {
  let id = location.hash.slice(2).split('?')[0] || 'consertos';
  if (id === 'garagem' || id === 'customizacoes') { state.tab = id; id = 'patio'; }
  return modules.some((m) => m.id === id && allowed(m)) ? id : 'consertos';
};
const module = (id) => modules.find((m) => m.id === id);
const discordRules = `<a class="nav-link" href="https://discord.com/channels/1573840611604168804/1576445031894483006" target="_blank" rel="noopener noreferrer">${icon('info')}<span>Regras <small>Abrir no Discord</small></span></a>`;
const discordLinks = `<div class="nav-group">DISCORD</div><a class="nav-link" href="https://discord.gg/atlaslife" target="_blank" rel="noopener noreferrer">${icon('external-link')}<span>Atlas Life <small>Abrir convite</small></span></a><a class="nav-link" href="https://discord.gg/yQ9ZvpUX7" target="_blank" rel="noopener noreferrer">${icon('external-link')}<span>Mecânica <small>Abrir convite</small></span></a>`;
const nav = (list) =>
  list
    .filter(allowed)
    .map(
      (m, i) =>
        `${i === 0 || list[i - 1].group !== m.group ? `<div class="nav-group">${m.group}</div>` : ''}<a class="nav-link ${current() === m.id ? 'active' : ''}" ${current() === m.id ? 'aria-current="page"' : ''} href="#/${m.id}">${icon(m.icon)}<span>${m.name}${m.pending ? '<small>Em criação</small>' : ''}</span></a>`,
    )
    .join('');

// Peças de interface
const card = (body, extra = '') => `<section class="card ${extra}">${body}</section>`;
const field = (id, label, control) =>
  `<div class="field"><label for="${id}">${label}</label>${control}</div>`;
const moneyField = (id, label, extra = '') =>
  field(
    id,
    label,
    `<div class="money"><span aria-hidden="true">$</span><input id="${id}" type="number" inputmode="decimal" min="0" step="any" placeholder="0" aria-describedby="form-note" ${extra}></div>`,
  );
const toggle = (id, label, detail) =>
  `<label class="row toggle"><span>${label}<small>${detail}</small></span><input id="${id}" type="checkbox" role="switch"></label>`;
const exempt = () => toggle('exempt', 'Policial ou bombeiro', 'Isento de cobrança');
const price = (label, value) =>
  `<div class="row"><span>${label}</span><strong>${money(value)}</strong></div>`;
const formNote = () => '<p id="form-note" class="form-note" role="status"></p>';
const steps = (items) => `<ol class="steps">${items.map((item) => `<li>${item}</li>`).join('')}</ol>`;
const list = (items) => `<ul class="rules">${items.map((item) => `<li>${item}</li>`).join('')}</ul>`;
const notice = (text) => `<p class="notice">${icon('info')}<span>${text}</span></p>`;
const sheet = (id, title, body) =>
  `<dialog class="sheet" id="${id}" aria-labelledby="${id}-title"><div class="sheet-body"><div class="sheet-head"><h2 id="${id}-title">${title}</h2><button class="icon-button" type="button" data-close aria-label="Fechar">${icon('x')}</button></div>${body}</div></dialog>`;
// Em telas largas o resumo fica ao lado do formulário; nas demais, abre pelo botão Detalhes.
const calculator = (form) =>
  `<div class="calc"><div class="stack">${form}</div>${card(`<h2>Resumo</h2><div class="result"></div>`, 'summary')}</div>`;
const totalBar = () =>
  `<div class="total-bar"><div><span class="total-bar-label"></span><strong class="total-bar-value"></strong></div><button class="button secondary" type="button" data-open="details">Detalhes</button></div>`;

const exemptRule =
  'Policiais e bombeiros não pagam por consertos, reboques, socorros ou uso da garagem. Doações são sempre voluntárias.';

// Telas
function repairs(embedded = false) {
  const categories = [...new Set(vehicles.map((vehicle) => vehicle.category))];
  const choices = categories.map((category) => `<div class="vehicle-group"><h3>${esc(category)}</h3>${vehicles.map((vehicle, i) => vehicle.category === category ? `<button type="button" class="vehicle-choice" data-vehicle="${i}" data-search="${esc(vehicle.name.toLocaleLowerCase('pt-BR'))}"><span>${esc(vehicle.name)}</span><small>${money(vehicle.price)}</small></button>` : '').join('')}</div>`).join('');
  const contents = card(`<div class="field"><span class="vehicle-label" id="vehicle-label">Veículo</span><button type="button" class="vehicle-select" data-open="vehicle-picker" aria-haspopup="dialog"><span id="vehicle-selected">Selecione um veículo</span><span aria-hidden="true">⌄</span></button><input id="vehicle-select" type="hidden" value=""></div><p class="vehicle-value" id="vehicle-value">Selecione um veículo para carregar o valor.</p><div class="damage-visual" aria-hidden="true"><div class="damage-smoke"><i></i><i></i><i></i></div><div class="damage-vehicle">${icon('car')}</div><svg class="damage-cracks" viewBox="0 0 240 120" fill="none"><path d="M68 38l15 13-9 7 19 9-8 15m54-48-10 16 14 7-10 9 18 13m-52-8 9-8 10 5 5-12"/><path d="M42 78l15-6 12 7m94-19 14 8 15-5"/></svg><div class="damage-sparks">✦　✧</div></div><div class="field damage-field"><label for="damage">Nível do dano <strong id="damage-label">Leve · 0%</strong></label><input id="damage" type="range" min="0" max="100" step="5" value="0"><div class="damage-scale"><span>Leve</span><span>Dano grave</span></div></div>${embedded ? '' : formNote()}`);
  const picker = sheet('vehicle-picker', 'Selecionar veículo', `<div class="field vehicle-search"><label for="vehicle-search">Buscar veículo</label><input id="vehicle-search" type="search" placeholder="Digite o nome" autocomplete="off"></div><div class="vehicle-list">${choices}<p class="vehicle-no-results" hidden>Nenhum veículo encontrado.</p></div>`);
  return embedded ? contents + picker : calculator(contents + notice('Policiais e bombeiros são isentos de cobrança. Doações são voluntárias.')) + picker;
}
function towing() {
  return calculator(
    card(field('km', 'Km rodados <small>(todo o percurso)</small>', `<div class="stepper km-stepper"><button type="button" data-km-step="-1" aria-label="Diminuir distância em 1 quilômetro">${icon('minus')}</button><div class="km-input"><input id="km" type="number" inputmode="decimal" min="0" step="any" placeholder="0" aria-describedby="form-note"><span aria-hidden="true">km</span></div><button type="button" data-km-step="1" aria-label="Aumentar distância em 1 quilômetro">${icon('plus')}</button></div>`) + '<div class="transport-advice" id="transport-advice" role="status">Informe a distância para saber como ir.</div>' + formNote()) +
    card(price('Mão de obra do atendimento', rules.towCall) + toggle('tow-extra', 'Reboque', `Somente guincho · + ${money(rules.towExtra)}`) + toggle('onsite-repair', 'Conserto no local', 'Calcular conforme veículo e dano'), 'rows') +
    `<div id="onsite-fields" hidden>${repairs(true)}</div><p class="notice tow-notice" id="tow-notice" hidden>${icon('info')}<span>Barcos não podem ser rebocados. Reboque de caminhões sujeito à confirmação.</span></p>` +
    notice('Policiais e bombeiros são isentos de cobrança. Doações são voluntárias.')
  );
}
function yard() {
  const tabs = [['patio', 'Pátio'], ['garagem', 'Garagem'], ['customizacoes', 'Customizações']];
  return `<div class="tabs patio-tabs" role="tablist" aria-label="Serviços">${tabs.map(([id, label]) => `<button type="button" role="tab" id="tab-${id}" aria-controls="panel-${id}" data-tab="${id}">${label}</button>`).join('')}</div><div role="tabpanel" id="panel-patio" aria-labelledby="tab-patio" tabindex="-1"><div id="yard-shared"></div></div><div role="tabpanel" id="panel-garagem" aria-labelledby="tab-garagem" tabindex="-1">${garage()}</div><div role="tabpanel" id="panel-customizacoes" aria-labelledby="tab-customizacoes" tabindex="-1">${customizationCatalog()}</div>`;
}
function customizationCatalog() {
  const item = value => `<div class="line"><span><strong>${esc(value.name)}</strong>${value.detail ? `<small> · ${esc(value.detail)}</small>` : ''}</span><span>Custo ${money(value.cost)}<br>${value.sale === null ? 'Não vender' : `Venda ${money(value.sale)}`}</span></div>`;
  const groups = [...new Set(customizations.map(value => value.category))];
  const choice = (value, index) => `<label class="line"><span><input type="checkbox" data-custom-index="${index}"> <strong>${esc(value.name)}</strong>${value.detail ? `<small> · ${esc(value.detail)}</small>` : ''}</span><span>Custo ${money(value.cost)}<br>Venda ${money(value.sale)}</span></label>`;
  return card('<h2>Customizações</h2><p>Selecione os serviços para calcular o atendimento. O mecânico paga o custo no sistema; a mão de obra é cobrada uma vez por atendimento.</p><p>Motor e rodas ainda não foram testados no servidor. O ganho de potência e torque é limitado a +35%.</p><div id="customization-quote" role="status">Selecione pelo menos um serviço.</div>') + groups.map(group => card(`<h3>${esc(group)}</h3>${customizations.map((value,index) => value.category === group ? choice(value,index) : '').join('')}`)).join('') + card(`<h3>Peças futuras</h3><p>Valores propostos; peças ainda indisponíveis no servidor.</p>${futureCustomizations.map(item).join('')}`);
}
function legalItemsReference() {
  const items = legalItems.map(value => `<div class="line"><strong>${esc(value.name)}</strong><span>Compra ${money(value.cost)}<br>${value.sale === null ? 'Não vender' : `Venda ${money(value.sale)}`}</span></div>`).join('');
  return card('<h2>Itens legais</h2><p>Valores de referência. O mecânico compra com dinheiro próprio e recebe o valor integral da venda.</p>') + card(items + `<p>Abastecimento no local: ${money(5000)}. Venda de galão: ${money(10000)}.</p>`);
}
function garage() {
  return calculator(
    card(price('Taxa por abertura', rules.garage), 'rows') +
      card(
        steps([
          'Mantenha a garagem fechada quando não estiver em uso.',
          'Após o pagamento ou confirmação de isenção, libere o acesso.',
          'Ao finalizar o atendimento, feche a garagem novamente.',
        ]),
      ) + notice('Policiais e bombeiros são isentos de cobrança. Doações são voluntárias.'),
  );
}
const paymentFields = (actual = false) => `<fieldset class="field"><legend>${actual ? "Pagamento" : "Simular pagamento combinado"}</legend><p>Preencha os valores pagos para ver quanto falta.</p>${moneyField('paid-clean', 'Dinheiro limpo', 'min="0" step="0.01"')}${moneyField('paid-dirty', 'Dinheiro sujo', 'min="0" step="0.01"')}<p id="payment-status" role="status"></p></fieldset>`;
function loans() {
  const days = Object.keys(rules.loanTerms).map(Number);
  return calculator(
    card(
      `${moneyField('principal', 'Valor solicitado', `max="${rules.loanMax}"`)}${formNote()}<fieldset class="field"><legend>Prazo em dias corridos</legend><div class="days">${days
        .map(
          (day) =>
            `<label><input type="radio" name="days" value="${day}" ${day === 7 ? 'checked' : ''}><span>${day} dias<br>${Math.round(rules.loanTerms[day] * 100)}% de juros</span></label>`,
        )
        .join(
          '',
        )}</div></fieldset>${paymentFields()}`,
    ),
  ) + '<div id="loans-shared"></div>';
}
function arms() {
  return calculator(card(`<fieldset class="field"><legend>Operação</legend><div class="weapon-modes"><label><input type="radio" name="weapon-mode" value="buy" checked><span>Comprar</span></label><label><input type="radio" name="weapon-mode" value="sell"><span>Vender</span></label></div></fieldset><div class="weapon-negotiation" id="lot-negotiation"><label for="lot-rate">Valor do lote <strong id="lot-price">Selecione as armas</strong></label><input type="range" id="lot-rate" min="0" max="100" step="1" value="50" disabled aria-label="Ajustar valor do lote entre mínimo e máximo"><div class="damage-scale"><span id="lot-min">Mínimo: —</span><span id="lot-max">Máximo: —</span></div></div><div class="weapon-list">${weapons.map((w, i) => `<div class="weapon-item"><div class="weapon-row"><div><strong>${esc(w.name)}</strong><small class="weapon-price" data-weapon-price="${i}"></small>${w.provisional ? '<small>Faixa de compra provisória</small>' : ''}</div><div class="weapon-stepper"><button type="button" data-weapon-step="-1" data-index="${i}" aria-label="Diminuir quantidade de ${esc(w.name)}">${icon('minus')}</button><input type="number" inputmode="numeric" min="0" max="${rules.weaponLimit}" value="0" data-weapon-quantity="${i}" aria-label="Quantidade de ${esc(w.name)}"><button type="button" data-weapon-step="1" data-index="${i}" aria-label="Aumentar quantidade de ${esc(w.name)}">${icon('plus')}</button></div></div></div>`).join('')}</div>${formNote()}${paymentFields(true)}`)) + '<div id="weapons-shared"></div>';
}
function pending(id) {
  return `<div class="empty">${icon(module(id).icon)}<h2>Este módulo está em desenvolvimento</h2><p>${id === 'mercadorias' ? 'A atividade ainda não está disponível. Até segunda ordem, nenhuma negociação de mercadorias restritas está autorizada pela Mecânica; aguardamos procedimentos e liberação pela Prefeitura.' : 'Os administradores ainda estão definindo os serviços e valores.'}</p></div>`;
}
// Regras de cada ferramenta, abertas pelo botão Regras do cabeçalho.
const ruleSheets = {
  consertos: () =>
    list([
      `O reparo pode custar até <strong>${rules.repairRate * 100}%</strong> do valor do veículo.`,
      `A mão de obra fixa de <strong>${money(rules.repairLabor)}</strong> é cobrada separadamente.`,
      `O reparo tem teto de <strong>${money(rules.repairCap)}</strong>; com mão de obra, o total máximo é <strong>${money(rules.repairCap + rules.repairLabor)}</strong>.`,
      'O limite é uma proteção, não uma meta. Avalie a gravidade e cobre um valor justo.',
      exemptRule,
      'O controle de dano sugere um valor proporcional ao limite; avalie o serviço e cobre com bom senso.',
      'Saveiro: valor de mercado sujeito a confirmação. Barcos: valor de referência de $ 3.000.000.',
    ]),
  guincho: () =>
    list([
      `Até 5 km: guincho, ${money(rules.towPerKm)} por km. Acima de 5 km: helicóptero, ${money(rules.heliPerKm)} por km; com reboque, use guincho em qualquer distância.`,
      `Mão de obra do atendimento: ${money(rules.towCall)}.`,
      `Reboque somente com guincho: mais ${money(rules.towExtra)}.`,
      'Considere todo o percurso até o cliente e, se houver reboque, até o destino. A volta do mecânico não entra.',
      'Conserto no local apenas até 80% de dano; acima disso, o veículo precisa ser consertado na base.',
      'Barcos não podem ser rebocados. Reboque de caminhões sujeito à confirmação.',
      'No conserto local, o reparo segue o limite habitual de 6% do veículo e de $ 30.000; a mão de obra do atendimento substitui a mão de obra da oficina.',
      exemptRule,
    ]),
  patio: () => list([exemptRule, 'O prazo de 30 minutos reais começa no registro do recolhimento.', 'Registre o recolhimento no canal de serviços.']),
  emprestimos: () =>
    list([
      `Máximo de <strong>${money(rules.loanMax)}</strong> por jogador, considerando todos os empréstimos.`,
      'Prazos e juros fixos: <strong>7 dias (20%), 15 dias (27%) ou 21 dias (35%)</strong>.',
      'Todo dinheiro deve sair e retornar pelo baú.',
      'Registre jogador, valores, prazo e responsável no canal; informe quando for quitado.',
    ]),
  armas: () =>
    list([
      `Máximo de <strong>${rules.weaponLimit} armas</strong> por negociação.`,
      'Negocie dentro das faixas exibidas para compra e venda. A faixa de compra da pistola .45 ainda precisa de confirmação.',
      'Use o dinheiro e o estoque do baú. Registre arma, quantidade, valores e responsável.',
      'É proibido negociar armas não autorizadas ou usar o estoque para fins pessoais.',
    ]),
};
function illegalActivities() {
  return `<div class="illegal-activities"><p class="notice">${icon('triangle-alert')}<span>RP fora da lei: participação por sua conta e risco. Você pode ser preso no RP.</span></p><div class="illegal-list">${modules.filter((item) => item.illegal).map((item) => `<a class="tile" href="#/${item.id}">${icon(item.icon)}<span><strong>${esc(item.name)}</strong><small>${item.pending ? 'Em criação' : esc(item.desc)}</small></span></a>`).join('')}</div></div>`;
}
const screens = {
  'itens-legais': legalItemsReference,
  sobre: () => card('<p>Olá, este app foi construído por mim, t1g4s, para usarmos na mecânica do Atlas Life RP. Vale lembrar que sou engenheiro de infraestrutura, e front-end não é meu forte. Porém, tentei fazer algo para melhorar o dia a dia de todos. Espero que gostem!</p>'),
  financeiro: () => '<div id="finance-root"></div>',
  ilegal: illegalActivities,
  consertos: repairs,
  guincho: towing,
  patio: yard,
  emprestimos: loans,
  armas: arms,
};
const hasTotal = (id) => ['consertos', 'guincho', 'patio', 'emprestimos', 'armas'].includes(id);
const shortcuts = [
  ['ilegal', 'Ilegal'],
  ['patio', 'Pátio'],
  ['consertos', 'Consertos'],
  ['guincho', 'Guincho'],
];
const isShortcut = (id) => shortcuts.some(([target]) => target === id) || Boolean(module(id)?.illegal);
const mobileNav = (id) =>
  `<nav class="mobile-nav" aria-label="Atalhos">${shortcuts.filter(([target]) => allowed(module(target))).map(([target, label]) => {
    const active = target === id || (target === 'ilegal' && module(id)?.illegal);
    return `<a href="#/${target}" ${active ? 'class="active"' : ''} ${target === id ? 'aria-current="page"' : ''}>${icon(module(target).icon)}<small>${label}</small></a>`;
  }).join('')}<button type="button" data-open="more" aria-haspopup="dialog" ${isShortcut(id) ? '' : 'class="active"'}>${icon('ellipsis')}<small>Mais</small></button></nav>`;

// Com o teclado virtual aberto, o app passa a ocupar só a área visível.
function syncKeyboard() {
  const viewport = window.visualViewport;
  if (!viewport) return;
  const root = document.documentElement;
  const typing = document.activeElement?.matches('input:not([type=checkbox], [type=radio]), select');
  const open = Boolean(typing) && viewport.scale < 1.05 && window.innerHeight - viewport.height > 120;
  root.classList.toggle('keyboard-open', open);
  root.style.setProperty('--visible-top', `${viewport.offsetTop}px`);
  root.style.setProperty('--visible-height', `${viewport.height}px`);
}
function keepFieldVisible() {
  syncKeyboard();
  if (document.documentElement.classList.contains('keyboard-open'))
    document.activeElement.scrollIntoView({ block: 'nearest' });
}
window.visualViewport?.addEventListener('resize', keepFieldVisible);
window.visualViewport?.addEventListener('scroll', syncKeyboard);
document.addEventListener('focusin', () => requestAnimationFrame(keepFieldVisible));
document.addEventListener('focusout', () => requestAnimationFrame(syncKeyboard));
// Um dialog modal escondido por CSS continuaria bloqueando a página.
['(max-width: 760px)', '(max-width: 1100px)'].forEach((query) =>
  window.matchMedia(query).addEventListener?.('change', () => {
    document.querySelectorAll('dialog[open]').forEach((dialog) => dialog.close());
  }),
);

const calculationScreens = ['consertos', 'guincho', 'emprestimos', 'armas'];
const sessionPrefix = 'atlas-calculo-v1-';
function calculationInputs() {
  return [...document.querySelectorAll('.screen input, .screen select')].filter((input) => input.id !== 'vehicle-search');
}
function saveCalculation(id) {
  if (!calculationScreens.includes(id)) return;
  try { sessionStorage.setItem(sessionPrefix + id, JSON.stringify(calculationInputs().map((input) => ({ value: input.value, checked: input.checked })))); } catch {}
}
function restoreCalculation(id) {
  if (!calculationScreens.includes(id)) return;
  try {
    const saved = JSON.parse(sessionStorage.getItem(sessionPrefix + id) || 'null');
    if (!Array.isArray(saved)) return;
    calculationInputs().forEach((input, i) => { if (saved[i]) { input.value = saved[i].value; if (input.type === 'radio' || input.type === 'checkbox') input.checked = saved[i].checked; } });
    const selected = document.querySelector('#vehicle-select');
    if (selected && selected.value !== '' && vehicles[Number(selected.value)]) document.querySelector('#vehicle-selected').textContent = vehicles[Number(selected.value)].name;
  } catch {}
}
function render() {
  const id = current(),
    m = module(id),
    title = m.name;
  app.innerHTML = `<div class="app">
<aside class="sidebar"><a class="brand" href="#/consertos"><img src="./logo.webp" alt=""><strong>ATLAS <span>RP</span></strong></a><nav aria-label="Principal">${nav(modules)}${discordRules}${discordLinks}<button class="nav-link account-nav-button" type="button" data-candidates hidden>${icon('user')}<span>Candidatos</span></button><button class="nav-link account-nav-button" type="button" data-account>${icon('user')}<span>Minha conta</span></button></nav>${installControl()}</aside>
<header class="header"><img src="./logo.webp" alt=""><div><h1>${title}</h1><p>Conteúdo fictício · Atlas RP</p></div>${calculationScreens.includes(id) ? '<button class="button secondary clear-button" type="button" data-clear>Limpar</button>' : ''}${ruleSheets[id] ? `<button class="button secondary" type="button" data-open="rules" aria-haspopup="dialog">${icon('info')} Regras</button>` : ''}</header>
${m.illegal ? `<p class="illegal">${icon('triangle-alert')}<span>RP fora da lei: participação por sua conta e risco. Você pode ser preso no RP.</span></p>` : ''}
<main class="screen ${id === 'consertos' ? 'repair-screen' : id === 'guincho' ? 'towing-screen' : ''}">${screens[id] ? screens[id]() : pending(id)}</main>
<div class="toast" role="status"></div>
${hasTotal(id) ? totalBar() : ''}${mobileNav(id)}</div>
${sheet('more', 'Mais', `<nav aria-label="Mais ferramentas"><button class="nav-link account-nav-button" type="button" data-candidates hidden>${icon('user')}<span>Candidatos</span></button><button class="nav-link account-nav-button" type="button" data-account>${icon('user')}<span>Minha conta</span></button>${nav(modules.filter((item) => !isShortcut(item.id)))}${discordRules}${discordLinks}</nav>${installControl()}`)}${hasTotal(id) ? sheet('details', 'Detalhes do cálculo', '<div class="result"></div>') : ''}${ruleSheets[id] ? sheet('rules', `Regras: ${m.name}`, ruleSheets[id]()) : ''}`;
  restoreCalculation(id);
  bind(id);
  updateInstallControls();
  syncKeyboard();
}
let toastTimer;
function toast(text) {
  const element = document.querySelector('.toast');
  element.textContent = text;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (element.textContent = ''), 2500);
}
function bind(id) {
  document
    .querySelectorAll('.install-button')
    .forEach((button) => button.addEventListener('click', installApp));
  document
    .querySelectorAll('[data-open]')
    .forEach((button) =>
      button.addEventListener('click', () => document.getElementById(button.dataset.open).showModal()),
    );
  document.querySelectorAll('dialog').forEach((dialog) =>
    dialog.addEventListener('click', (event) => {
      // O conteúdo preenche o dialog: clique no próprio dialog é clique no fundo.
      if (event.target === dialog || event.target.closest('a, [data-close]')) dialog.close();
    }),
  );
  document.querySelector('[data-clear]')?.addEventListener('click', () => {
    try { sessionStorage.removeItem(sessionPrefix + id); } catch {}
    render();
    toast('Cálculo limpo.');
  });
  if (id === 'financeiro') mountFinance(document.querySelector('#finance-root'));
  if (id === 'patio') mountYard(document.querySelector('#yard-shared'));
  if (id === 'armas') mountWeapons(document.querySelector('#weapons-shared'));
  if (id === 'emprestimos') mountLoans(document.querySelector('#loans-shared'));
  if (id === 'patio') {
    const choices = [...document.querySelectorAll('[data-custom-index]')], quote = document.querySelector('#customization-quote');
    const updateCustomization = () => {
      const selected = choices.filter(input => input.checked).map(input => customizations[Number(input.dataset.customIndex)]);
      if (!selected.length) { quote.textContent = 'Selecione pelo menos um serviço.'; return; }
      const result = customizationQuote(selected);
      const gain = selected.reduce((sum,item) => sum + (item.powerGain || 0),0);
      quote.innerHTML = `<p>Custo no sistema: <strong>${money(result.cost)}</strong></p><p>Preço dos serviços: ${money(result.sale)} · mão de obra: ${money(result.labor)}</p><p>Total para o cliente: <strong>${money(result.total)}</strong></p>${gain > 35 ? `<p>Os ganhos selecionados somam ${gain}%; potência e torque ficam limitados a +35%.</p>` : ''}`;
    };
    choices.forEach(input => input.addEventListener('change', updateCustomization));
  }
  const tabs = [...document.querySelectorAll('[data-tab]')];
  const selectTab = (tab) => {
    state.tab = tab;
    tabs.forEach((button) => {
      const selected = button.dataset.tab === tab;
      button.classList.toggle('selected', selected);
      button.setAttribute('aria-selected', selected);
      button.tabIndex = selected ? 0 : -1;
      document.getElementById(`panel-${button.dataset.tab}`).hidden = !selected;
    });
    document.querySelector('.total-bar').hidden = tab !== 'garagem';
  };
  tabs.forEach((button, index) => {
    button.addEventListener('click', () => selectTab(button.dataset.tab));
    button.addEventListener('keydown', (event) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (!step) return;
      event.preventDefault();
      const next = tabs[(index + step + tabs.length) % tabs.length];
      selectTab(next.dataset.tab);
      next.focus();
    });
  });
  if (tabs.length) selectTab(state.tab);
  let summary = '';
  const results = document.querySelectorAll('.result');
  const details = document.querySelector('[data-open=details]');
  const showTotal = (label, value) => {
    if (!details) return;
    document.querySelector('.total-bar-label').textContent = label;
    document.querySelector('.total-bar-value').textContent = value;
    details.disabled = !summary;
  };
  const note = (text, warning = false) => {
    const element = document.querySelector('#form-note');
    if (!element) return;
    element.classList.toggle('warning', warning);
    if (element.textContent !== text) element.textContent = text;
  };
  const picked = (name) => Number(document.querySelector(`[name=${name}]:checked`)?.value);
  const val = (id) => Number(document.getElementById(id)?.value);
  const checked = (id) => document.getElementById(id)?.checked;
  const output = (rows, total, label = 'Total a cobrar') => {
    const html =
      rows.map(([a, b]) => `<div class="line"><span>${a}</span><strong>${esc(b)}</strong></div>`).join('') +
      `<div class="line total"><span>${label}</span><strong>${total}</strong></div>`;
    results.forEach((element) => (element.innerHTML = html));
    summary =
      `ATLAS RP — ${mTitle()}\n\n` + rows.map(([a, b]) => `${a}: ${b}`).join('\n') + `\n${label}: ${total}`;
    showTotal(label, total);
  };
  const updatePayment = total => {
    const status = document.querySelector('#payment-status');
    if (!status) return;
    const clean = val('paid-clean'), dirty = val('paid-dirty');
    const inputs = ['paid-clean','paid-dirty'].map(key => document.getElementById(key));
    if (inputs.some(input => input.validity.badInput || !input.validity.valid) || !Number.isFinite(clean) || !Number.isFinite(dirty) || clean < 0 || dirty < 0) { status.textContent = 'Informe valores válidos.'; return; }
    try {
      const result = mixedPayment(Math.round(total * 100), Math.round(clean * 100), Math.round(dirty * 100));
      status.textContent = result.overpaid ? 'O valor informado excede o total.' : `Faltam ${money(result.remainingClean / 100)} limpos ou ${money(result.remainingDirty / 100)} sujos.`;
    } catch { status.textContent = 'Informe valores válidos.'; }
  };
  const mTitle = () => module(id).name.toUpperCase();
  const stepButtons = document.querySelectorAll('[data-step]');
  stepButtons.forEach((button) =>
    button.addEventListener('click', () => {
      const next = Math.trunc(val('quantity')) + Number(button.dataset.step);
      document.querySelector('#quantity').value = Math.min(rules.weaponLimit, Math.max(1, next));
      update();
    }),
  );
  function update() {
    saveCalculation(id);
    summary = '';
    showTotal('Preencha os dados', '—');
    results.forEach((element) => (element.textContent = 'Preencha os dados para ver o cálculo.'));
    if (id === 'guincho') {
      document.querySelector('#onsite-fields').hidden = !checked('onsite-repair');
      document.querySelector('#tow-notice').hidden = !checked('tow-extra');
      const kmInput = document.querySelector('#km');
      const distance = val('km');
      const heli = distance > 5 && !checked('tow-extra');
      document.querySelector('#transport-advice').textContent = kmInput.value === '' || kmInput.validity.badInput || distance < 0 || !Number.isFinite(distance) ? 'Informe a distância para saber como ir.' : `${heli ? 'Vá de helicóptero' : 'Vá de guincho'} · ${money(heli ? rules.heliPerKm : rules.towPerKm)} por km`;
      const extra = document.querySelector('#tow-extra');
      extra.disabled = false;
    }
    if (id === 'consertos' || (id === 'guincho' && checked('onsite-repair'))) {
      const select = document.querySelector('#vehicle-select');
      const damage = val('damage');
      const level = damage < 35 ? 'Leve' : id === 'guincho' ? (damage <= 80 ? 'Moderado' : 'Crítico') : damage < 70 ? 'Moderado' : 'Grave';
      const slider = document.querySelector('#damage');
      document.querySelector('#damage-label').textContent = `${level} · ${damage}%`;
      slider.setAttribute('aria-valuetext', `${level}, ${damage}% do limite`);
      document.querySelector('.damage-visual').style.setProperty('--damage', damage / 100);
      slider.style.setProperty('--progress', `${damage}%`);
      if (select.value === '') {
        document.querySelector('#vehicle-value').textContent = 'Selecione um veículo para carregar o valor.';
        note('Selecione um veículo para continuar.');
        return;
      }
      const vehicle = vehicles[Number(select.value)];
      const limit = repair(vehicle.price, 0).limit;
      const amount = Math.round(limit * damage / 100);
      const result = repair(vehicle.price, amount);
      document.querySelector('#vehicle-value').textContent = `Valor do veículo: ${money(vehicle.price)}${vehicle.name === 'Saveiro' ? ' · sujeito a confirmação' : vehicle.name === 'Barco' ? ' · valor de referência' : ''}`;
      document.querySelector('.damage-vehicle').innerHTML = vehicle.image ? `<img src="${vehicle.image}" alt="">` : icon(vehicle.category === 'Caminhões e carga' ? 'truck' : vehicle.category === 'Aeronaves' ? 'helicopter' : vehicle.category === 'Embarcações' ? 'boat' : 'car');
      if (id === 'guincho' && checked('onsite-repair') && damage > 80) { note('Dano crítico: o conserto deve ser feito na base. Desmarque o conserto no local e avalie o reboque.', true); return; }
      note(`Limite do reparo: ${money(limit)}. Ajuste o dano conforme a avaliação.`);
      if (id === 'consertos') output([['Veículo', vehicle.name], ['Valor de mercado', money(vehicle.price)], ['Limite do reparo', money(limit)], ['Dano', `${level} · ${damage}%`], ['Reparo', money(amount)], ['Mão de obra', money(rules.repairLabor)]], money(result.total));
    }
    if (id === 'guincho') {
      const input = document.querySelector('#km');
      const km = val('km');
      const extra = document.querySelector('#tow-extra');
      const helicopter = km > 5 && !extra.checked;
      if (input.validity.badInput || km < 0 || !Number.isFinite(km)) { note('Informe uma distância válida em km.', true); return; }
      if (input.value === '') { note('Informe os km para calcular.'); return; }
      const r = tow(km, extra.checked);
      const rows = [['Deslocamento', `${helicopter ? 'Helicóptero' : 'Guincho'} · ${km.toLocaleString('pt-BR')} km × ${money(r.rate)}`], ['Distância', money(r.distance)], ['Mão de obra', money(rules.towCall)], ['Reboque', extra.checked ? money(r.extra) : 'Não solicitado']];
      let total = r.total;
      if (checked('onsite-repair')) {
        const select = document.querySelector('#vehicle-select');
        if (select.value === '') { note('Selecione um veículo para calcular o conserto.'); return; }
        const vehicle = vehicles[Number(select.value)];
        const limit = repair(vehicle.price, 0).limit;
        const damage = val('damage');
        const amount = Math.round(limit * damage / 100);
        rows.push(['Veículo', vehicle.name], ['Limite do reparo', money(limit)], ['Dano', `${damage}%`], ['Reparo no local', money(amount)]);
        total += amount;
      }
      note(`${helicopter ? 'Helicóptero' : 'Guincho'} · ${money(r.rate)} por km${extra.checked && km > 5 ? ' · guincho necessário para reboque' : ''}.`);
      output(rows, money(total));
    }
    if (id === 'patio')
      output(
        [
          ['Abertura', money(rules.garage)],
        ],
        money(rules.garage),
      );
    if (id === 'emprestimos') {
      let p = val('principal'),
        d = picked('days');
      if (
        !p ||
        p < 0 ||
        p > rules.loanMax ||
        !Number.isFinite(p) ||
        !Number.isInteger(d) ||
        !Object.hasOwn(rules.loanTerms, d)
      ) {
        if (document.querySelector('#principal').value)
          note(`Informe um valor entre $ 1 e ${money(rules.loanMax)}.`, true);
        else note(`Máximo de ${money(rules.loanMax)} por jogador, somando todos os empréstimos.`);
        return;
      }
      note(`Máximo de ${money(rules.loanMax)} por jogador, somando todos os empréstimos.`);
      let r = loan(p, d),
        rows = [
          ['Principal', money(p)],
          ['Juros fixos', `${Math.round(rules.loanTerms[d] * 100)}% · ${money(r.interest)}`],
          ['Prazo', d + ' dia(s)'],
          ['Mecânica (5%)', money(r.shop)],
          [`Funcionário (${Math.round((rules.loanTerms[d] - rules.loanShop) * 100)}%)`, money(r.worker)],
          ['Retorno ao baú', money(r.chest)],
        ];
      updatePayment(r.total);
      output(rows, `${money(r.total)} (${money(dirtyPrice(r.total))} sujo)`, 'Total a receber');
    }
    if (id === 'armas') {
      const mode = document.querySelector('[name="weapon-mode"]:checked').value;
      const quantities = [...document.querySelectorAll('[data-weapon-quantity]')].map((input) => input.value === '' ? NaN : Number(input.value));
      const count = quantities.reduce((sum, quantity) => sum + quantity, 0);
      const negotiation = document.querySelector('#lot-negotiation');
      const slider = document.querySelector('#lot-rate');
      const valid = quantities.every((q) => Number.isInteger(q) && q >= 0) && count > 0 && count <= rules.weaponLimit;
      const min = weapons.reduce((sum, weapon, i) => sum + (quantities[i] || 0) * weapon[`${mode}Min`], 0);
      const max = weapons.reduce((sum, weapon, i) => sum + (quantities[i] || 0) * weapon[`${mode}Max`], 0);
      const fraction = Number(slider.value) / 100;
      slider.dataset.level = fraction < 0.4 ? (mode === 'buy' ? 'low' : 'high') : fraction <= 0.6 ? 'medium' : (mode === 'buy' ? 'high' : 'low');
      const unitPrice = (weapon) => Math.round((weapon[`${mode}Min`] + (weapon[`${mode}Max`] - weapon[`${mode}Min`]) * fraction) * 100) / 100;
      const lotTotal = weapons.reduce((sum, weapon, i) => sum + (quantities[i] || 0) * unitPrice(weapon), 0);
      negotiation.hidden = false;
      slider.disabled = !valid;
      document.querySelector('#lot-price').textContent = valid ? `${count} ${count === 1 ? 'arma' : 'armas'} · ${money(lotTotal)}` : 'Selecione as armas';
      document.querySelector('#lot-min').textContent = `Mínimo: ${valid ? money(min) : '—'}`;
      document.querySelector('#lot-max').textContent = `Máximo: ${valid ? money(max) : '—'}`;
      slider.setAttribute('aria-valuetext', valid ? money(lotTotal) : 'Selecione as armas');
      weapons.forEach((weapon, i) => {
        document.querySelector(`[data-weapon-price="${i}"]`).textContent = `${money(weapon[`${mode}Min`])} a ${money(weapon[`${mode}Max`])} por unidade`;
      });
      document.querySelectorAll('[data-weapon-step]').forEach((button) => {
        const q = quantities[Number(button.dataset.index)];
        button.disabled = button.dataset.weaponStep === '-1' ? !Number.isFinite(q) || q <= 0 : Number.isFinite(count) && count >= rules.weaponLimit;
      });
      if (quantities.some((q) => !Number.isInteger(q) || q < 0) || count > rules.weaponLimit) {
        note(`Informe quantidades inteiras; o limite é ${rules.weaponLimit} armas no total.`, true);
        return;
      }
      if (!count) { note('Selecione a quantidade de cada arma para calcular.'); return; }
      note(`${count} de ${rules.weaponLimit} armas por negociação.`);
      const selected = weapons.flatMap((weapon, i) => quantities[i] ? [[`${weapon.name} × ${quantities[i]} · ${money(unitPrice(weapon, i))} cada`, money(quantities[i] * unitPrice(weapon, i))]] : []);
      const total = weapons.reduce((sum, weapon, i) => sum + (quantities[i] ? quantities[i] * unitPrice(weapon, i) : 0), 0);
      if (mode === 'sell') {
        const reference = weapons.reduce((sum, weapon, i) => sum + (quantities[i] || 0) * weapon.buyMax, 0);
        const profit = Math.round((total - reference) * 100) / 100;
        const worker = Math.round(profit * rules.weaponWorker * 100) / 100;
        selected.push(['Referência: máximo de compra', money(reference)], ['Excedente da venda', money(profit)], ['Oficina (10% do excedente)', money(Math.round((profit - worker) * 100) / 100)], ['Mecânico (90% do excedente)', money(worker)]);
      }
      updatePayment(total);
      output(selected, `${money(total)} (${money(dirtyPrice(total))} sujo)`, mode === 'buy' ? 'Total da compra' : 'Total da venda');
    }
  }
  const vehiclePicker = document.querySelector('#vehicle-picker');
  if (vehiclePicker) {
    const search = vehiclePicker.querySelector('#vehicle-search');
    const choices = [...vehiclePicker.querySelectorAll('[data-vehicle]')];
    const normalize = (text) => text.toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    search.addEventListener('input', () => {
      const query = normalize(search.value.trim());
      choices.forEach((choice) => { choice.hidden = !normalize(choice.dataset.search).includes(query); });
      vehiclePicker.querySelectorAll('.vehicle-group').forEach((group) => { group.hidden = !group.querySelector('.vehicle-choice:not([hidden])'); });
      vehiclePicker.querySelector('.vehicle-no-results').hidden = choices.some((choice) => !choice.hidden);
    });
    choices.forEach((choice) => choice.addEventListener('click', () => {
      const index = Number(choice.dataset.vehicle);
      document.querySelector('#vehicle-select').value = index;
      document.querySelector('#vehicle-selected').textContent = vehicles[index].name;
      vehiclePicker.close();
      update();
    }));
  }
  document.querySelectorAll('[data-weapon-step]').forEach((button) => button.addEventListener('click', () => {
    const input = document.querySelector(`[data-weapon-quantity="${button.dataset.index}"]`);
    const current = Number(input.value);
    input.value = Math.max(0, Math.min(rules.weaponLimit, (Number.isInteger(current) ? current : 0) + Number(button.dataset.weaponStep)));
    update();
  }));
  document.querySelectorAll('[data-km-step]').forEach((button) => button.addEventListener('click', () => {
    const input = document.querySelector('#km');
    const current = Number(input.value);
    input.value = Math.max(0, Math.round(((Number.isFinite(current) ? current : 0) + Number(button.dataset.kmStep)) * 1000) / 1000);
    update();
  }));
  if (id === 'guincho') {
    document.querySelector('#tow-extra').addEventListener('input', (event) => { if (event.target.checked) document.querySelector('#onsite-repair').checked = false; });
    document.querySelector('#onsite-repair').addEventListener('input', (event) => { if (event.target.checked) document.querySelector('#tow-extra').checked = false; });
  }
  document.querySelectorAll('input, select').forEach((el) => el.addEventListener('input', update));
  update();

}
window.addEventListener('hashchange', async () => {
  const generation = ++navigationGeneration;
  try { await refreshCurrentUser(); roleVerified = true; } catch { roleVerified = false; }
  if (generation === navigationGeneration) render();
});
async function refreshVisibleRole() {
  if (document.hidden) return;
  const previous = getCurrentUser()?.role, verified = roleVerified, generation = ++navigationGeneration;
  try { await refreshCurrentUser(); roleVerified = true; } catch { roleVerified = false; }
  if (generation === navigationGeneration && (previous !== getCurrentUser()?.role || verified !== roleVerified)) render();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshVisibleRole(); });
setInterval(refreshVisibleRole, 30000);
render();
if ('serviceWorker' in navigator)
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
