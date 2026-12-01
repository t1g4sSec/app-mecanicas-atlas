import { rules, weapons, vehicles, modules, money, repair, loan, tow } from './data.js';
import { icon } from './icons.js';
const app = document.querySelector('#app');
const state = { tab: 'guincho' };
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
const current = () => {
  const id = location.hash.slice(2).split('?')[0] || 'inicio';
  return modules.some((m) => m.id === id) ? id : 'inicio';
};
const module = (id) => modules.find((m) => m.id === id);
const nav = (list) =>
  list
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
  `<div class="calc"><div class="stack">${form}</div>${card(`<h2>Resumo</h2><div class="result"></div><button class="button" type="button" data-copy>${icon('copy')} Copiar resumo</button>`, 'summary')}</div>`;
const totalBar = () =>
  `<div class="total-bar"><div><span class="total-bar-label"></span><strong class="total-bar-value"></strong></div><button class="button secondary" type="button" data-open="details">Detalhes</button><button class="button" type="button" data-copy>Copiar</button></div>`;

const exemptRule =
  'Policiais e bombeiros não pagam por consertos, reboques, socorros ou uso da garagem. Doações são sempre voluntárias.';

// Telas
function home() {
  const tile = (m, i) =>
    `<a href="#/${m.id}" class="tile ${i === 0 ? 'tile-main' : ''}">${icon(m.icon)}<span><strong>${m.name}</strong><small ${m.illegal ? 'class="illegal-tag"' : ''}>${m.illegal ? 'RP fora da lei' : m.desc}</small></span></a>`;
  const tools = modules.filter((m) => m.id !== 'inicio');
  return `<div class="home"><div class="tiles">${tools
    .filter((m) => !m.pending)
    .map(tile)
    .join('')}</div><div class="soon"><h2>Em criação</h2><div>${tools
    .filter((m) => m.pending)
    .map((m) => `<a href="#/${m.id}">${icon(m.icon)}<span>${m.name}</span></a>`)
    .join('')}</div></div>${installControl()}</div>`;
}
function repairs() {
  const picker = vehicles.length
    ? `<div class="vehicle-picker"><span class="vehicle-image" aria-hidden="true">${icon('car')}</span>${field('vehicle-select', 'Selecionar veículo', `<select id="vehicle-select"><option value="">Selecione um veículo</option>${vehicles.map((v, i) => `<option value="${i}">${esc(v.name)} — ${money(v.price)}</option>`).join('')}</select>`)}</div>`
    : '';
  return calculator(
    card(
      `${picker}${field('vehicle', 'Veículo <small>(opcional)</small>', '<input id="vehicle" type="text" placeholder="Nome do veículo" autocomplete="off">')}${moneyField('market', 'Valor de mercado do veículo')}${moneyField('proposed', 'Valor avaliado para o reparo')}${formNote()}`,
    ) + card(exempt(), 'rows'),
  );
}
function towing() {
  const tabs = [
    ['guincho', 'Guincho'],
    ['patio', 'Pátio'],
    ['desmanche', 'Desmanche'],
  ];
  const panel = (id, body) =>
    `<div role="tabpanel" id="panel-${id}" aria-labelledby="tab-${id}" tabindex="-1">${body}</div>`;
  return `<div class="tabs" role="tablist" aria-label="Serviços">${tabs
    .map(
      ([id, label]) =>
        `<button type="button" role="tab" id="tab-${id}" aria-controls="panel-${id}" data-tab="${id}">${label}</button>`,
    )
    .join('')}</div>${panel(
    'guincho',
    calculator(
      card(
        field(
          'km',
          'Km rodados <small>(todo o percurso)</small>',
          '<input id="km" type="number" inputmode="decimal" min="0" step="any" placeholder="0" aria-describedby="form-note">',
        ) + formNote(),
      ) +
        card(
          price('Taxa fixa por chamado', rules.towCall) +
            toggle('tow-extra', 'Reboque solicitado pelo cliente', `+ ${money(rules.towExtra)}`) +
            exempt(),
          'rows',
        ),
    ),
  )}${panel(
    'patio',
    card(
      steps([
        'Verifique se o proprietário está por perto e permita que regularize a situação.',
        'Recolha o veículo ao pátio e aplique a multa com /multar.',
        'Avise o proprietário no chat global e registre o recolhimento no canal de serviços.',
        'O prazo de 30 minutos reais começa no registro do recolhimento.',
      ]),
    ) +
      notice(
        'A tabela de taxas de retirada por categoria ainda não foi fornecida. Não há cobrança por diária definida.',
      ),
  )}${panel(
    'desmanche',
    card(
      list([
        'O desmanche só pode ser realizado após <strong>30 minutos reais</strong>, contados a partir do registro do recolhimento.',
        'O valor obtido pertence integralmente ao mecânico que realizou o desmanche.',
      ]),
    ) + notice('Não há fórmula ou tabela de valores definida para cálculo.'),
  )}`;
}
function garage() {
  return calculator(
    card(price('Taxa por abertura', rules.garage) + exempt(), 'rows') +
      card(
        steps([
          'Mantenha a garagem fechada quando não estiver em uso.',
          'Após o pagamento ou confirmação de isenção, libere o acesso.',
          'Ao finalizar o atendimento, feche a garagem novamente.',
        ]),
      ),
  );
}
function loans() {
  const days = Array.from({ length: rules.loanDays }, (_, i) => i + 1);
  return calculator(
    card(
      `${moneyField('principal', 'Valor solicitado', `max="${rules.loanMax}"`)}${formNote()}<fieldset class="field"><legend>Prazo em dias corridos</legend><div class="days">${days
        .map(
          (day) =>
            `<label><input type="radio" name="days" value="${day}" ${day === rules.loanDays ? 'checked' : ''}><span>${day}</span></label>`,
        )
        .join(
          '',
        )}</div></fieldset>${field('date', 'Data do empréstimo <small>(opcional)</small>', '<input id="date" type="date">')}`,
    ),
  );
}
function arms() {
  return calculator(
    card(
      `<fieldset class="field"><legend>Arma</legend><div class="options">${weapons
        .map(
          (w, i) =>
            `<label><input type="radio" name="weapon" value="${i}" ${i === 0 ? 'checked' : ''}><span class="option"><strong>${w.name}</strong><small>Compra até ${money(w.buy)}<br>Venda ${money(w.sell)}</small></span></label>`,
        )
        .join(
          '',
        )}</div></fieldset>${field('quantity', 'Quantidade', `<div class="stepper"><button type="button" data-step="-1" aria-label="Diminuir quantidade">${icon('minus')}</button><input id="quantity" type="number" inputmode="numeric" min="1" max="${rules.weaponLimit}" value="1" aria-describedby="form-note"><button type="button" data-step="1" aria-label="Aumentar quantidade">${icon('plus')}</button></div>`)}${formNote()}`,
    ),
  );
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
      `O teto total por conserto é de <strong>${money(rules.repairCap)}</strong>, incluindo a mão de obra.`,
      'O limite é uma proteção, não uma meta. Avalie a gravidade e cobre um valor justo.',
      exemptRule,
      ...(vehicles.length
        ? []
        : [
            'O catálogo oficial de veículos ainda não foi fornecido. Informe o valor de mercado manualmente.',
          ]),
    ]),
  guincho: () =>
    list([
      `Taxa fixa de <strong>${money(rules.towCall)}</strong> por chamado.`,
      `Mais <strong>${money(rules.towPerKm)} por km</strong> de todo o percurso: da saída do mecânico até o cliente e, se houver reboque, até o destino. A volta do mecânico não entra.`,
      `Mais <strong>${money(rules.towExtra)}</strong> se o cliente pedir reboque.`,
      'Trechos menores que 1 km são cobrados proporcionalmente.',
      'Conserto no local é calculado separadamente, conforme as regras de consertos.',
      exemptRule,
    ]),
  garagem: () => list([exemptRule]),
  emprestimos: () =>
    list([
      `Máximo de <strong>${money(rules.loanMax)}</strong> por jogador, considerando todos os empréstimos.`,
      `Prazo de até <strong>${rules.loanDays} dias reais</strong>.`,
      'Todo dinheiro deve sair e retornar pelo baú.',
      'Registre jogador, valores, prazo e responsável no canal; informe quando for quitado.',
    ]),
  armas: () =>
    list([
      `Máximo de <strong>${rules.weaponLimit} armas</strong> por negociação.`,
      'A compra deve respeitar o valor máximo; o cálculo considera esse valor.',
      'Use o dinheiro e o estoque do baú. Registre arma, quantidade, valores e responsável.',
      'É proibido negociar armas não autorizadas ou usar o estoque para fins pessoais.',
    ]),
};
const screens = {
  inicio: home,
  consertos: repairs,
  guincho: towing,
  garagem: garage,
  emprestimos: loans,
  armas: arms,
};
const hasTotal = (id) => ['consertos', 'guincho', 'garagem', 'emprestimos', 'armas'].includes(id);
const shortcuts = [
  ['inicio', 'Início'],
  ['consertos', 'Consertos'],
  ['guincho', 'Guincho'],
  ['garagem', 'Garagem'],
];
const isShortcut = (id) => shortcuts.some(([target]) => target === id);
// Páginas sem atalho próprio ficam sinalizadas no botão Mais.
const mobileNav = (id) =>
  `<nav class="mobile-nav" aria-label="Atalhos">${shortcuts
    .map(
      ([target, label]) =>
        `<a href="#/${target}" ${target === id ? 'class="active" aria-current="page"' : ''}>${icon(module(target).icon)}<small>${label}</small></a>`,
    )
    .join(
      '',
    )}<button type="button" data-open="more" aria-haspopup="dialog" ${isShortcut(id) ? '' : 'class="active"'}>${icon('ellipsis')}<small>Mais</small></button></nav>`;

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

function render() {
  const id = current(),
    m = module(id),
    title = id === 'inicio' ? 'Central da Mecânica' : m.name;
  app.innerHTML = `<div class="app">
<aside class="sidebar"><a class="brand" href="#/inicio"><img src="./logo.webp" alt=""><strong>ATLAS <span>RP</span></strong></a><nav aria-label="Principal">${nav(modules)}</nav>${installControl()}</aside>
<header class="header"><img src="./logo.webp" alt=""><div><h1>${title}</h1><p>Conteúdo fictício · Atlas RP</p></div>${ruleSheets[id] ? `<button class="button secondary" type="button" data-open="rules" aria-haspopup="dialog">${icon('info')} Regras</button>` : ''}</header>
${m.illegal ? `<p class="illegal">${icon('triangle-alert')}<span>RP fora da lei: participação por sua conta e risco. Você pode ser preso no RP.</span></p>` : ''}
<main class="screen">${screens[id] ? screens[id]() : pending(id)}</main>
<div class="toast" role="status"></div>
${hasTotal(id) ? totalBar() : ''}${mobileNav(id)}</div>
${sheet('more', 'Mais', `<nav aria-label="Mais ferramentas">${nav(modules.filter((item) => !isShortcut(item.id)))}</nav>${installControl()}`)}${hasTotal(id) ? sheet('details', 'Detalhes do cálculo', '<div class="result"></div>') : ''}${ruleSheets[id] ? sheet('rules', `Regras: ${m.name}`, ruleSheets[id]()) : ''}`;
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
    document.querySelector('.total-bar').hidden = tab !== 'guincho';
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
    summary = '';
    showTotal('Preencha os dados', '—');
    results.forEach((element) => (element.textContent = 'Preencha os dados para ver o cálculo.'));
    if (id === 'consertos') {
      let market = val('market'),
        p = val('proposed');
      if (!market || market < 0 || p < 0 || !Number.isFinite(market) || !Number.isFinite(p)) {
        if (market < 0 || p < 0) note('Informe valores válidos para calcular.', true);
        else note(vehicles.length ? '' : 'Catálogo indisponível: informe o valor do veículo.');
        return;
      }
      let r = repair(market, p, checked('exempt'));
      if (p > r.limit) note(`Acima do limite: serão considerados ${money(r.limit)}.`, true);
      else note(`Limite do reparo: ${money(r.limit)}${r.capped ? ' (teto aplicado)' : ''}.`);
      let rows = [
        ['Veículo', document.querySelector('#vehicle').value || 'Não informado'],
        ['Valor de mercado', money(market)],
        ['Limite do reparo', money(r.limit)],
        ['Reparo considerado', money(Math.min(p, r.limit))],
        ['Mão de obra', money(rules.repairLabor)],
      ];
      if (checked('exempt')) rows.push(['Isenção', 'Policial ou bombeiro']);
      if (r.capped) rows.push(['Teto', 'Aplicado ao limite total']);
      output(rows, money(r.total));
    }
    if (id === 'guincho') {
      const input = document.querySelector('#km'),
        km = val('km'),
        free = checked('exempt'),
        invalid = input.validity.badInput || km < 0 || !Number.isFinite(km),
        empty = input.value === '' && !invalid;
      if (invalid) {
        note('Informe uma distância válida em km.', true);
        return;
      }
      if (empty && !free) {
        note(`Informe os km para calcular. Cada km custa ${money(rules.towPerKm)}.`);
        return;
      }
      const r = tow(km, checked('tow-extra'), free);
      note(
        empty
          ? 'Isento: não precisa informar os km.'
          : `${km.toLocaleString('pt-BR')} km = ${money(r.distance)}`,
      );
      output(
        [
          ['Taxa fixa', money(rules.towCall)],
          [
            'Km rodados',
            empty
              ? 'Não informado'
              : `${km.toLocaleString('pt-BR')} km × ${money(rules.towPerKm)} = ${money(r.distance)}`,
          ],
          ['Reboque', checked('tow-extra') ? money(r.extra) : 'Não solicitado'],
          ...(free ? [['Isenção', 'Policial ou bombeiro']] : []),
        ],
        money(r.total),
      );
    }
    if (id === 'garagem')
      output(
        [
          ['Abertura', money(rules.garage)],
          ...(checked('exempt') ? [['Isenção', 'Policial ou bombeiro']] : []),
        ],
        money(checked('exempt') ? 0 : rules.garage),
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
        d < 1 ||
        d > rules.loanDays
      ) {
        if (document.querySelector('#principal').value)
          note(`Informe um valor entre $ 1 e ${money(rules.loanMax)}.`, true);
        else note(`Máximo de ${money(rules.loanMax)} por jogador, somando todos os empréstimos.`);
        return;
      }
      note(`Máximo de ${money(rules.loanMax)} por jogador, somando todos os empréstimos.`);
      let r = loan(p),
        rows = [
          ['Principal', money(p)],
          ['Juros fixos', '20% · ' + money(r.interest)],
          ['Prazo', d + ' dia(s)'],
          ['Mecânica (5%)', money(r.shop)],
          ['Funcionário (15%)', money(r.worker)],
          ['Retorno ao baú', money(r.chest)],
        ];
      let date = document.querySelector('#date').value;
      if (date) {
        let dt = new Date(date + 'T12:00:00');
        dt.setDate(dt.getDate() + d);
        rows.push(['Vencimento', dt.toLocaleDateString('pt-BR')]);
      }
      output(rows, money(r.total), 'Total a receber');
    }
    if (id === 'armas') {
      let w = weapons[picked('weapon')],
        q = val('quantity');
      stepButtons.forEach((button) => {
        button.disabled = button.dataset.step === '1' ? q >= rules.weaponLimit : q <= 1;
      });
      if (!Number.isInteger(q) || q < 1 || q > rules.weaponLimit) {
        note(`Informe uma quantidade inteira entre 1 e ${rules.weaponLimit}.`, true);
        return;
      }
      note(`Máximo de ${rules.weaponLimit} armas por negociação.`);
      let profit = (w.sell - w.buy) * q;
      output(
        [
          ['Arma', w.name],
          ['Quantidade', q],
          ['Compra máxima', money(w.buy * q)],
          ['Lucro estimado', money(profit)],
          ['Mecânica (20%)', money(profit * rules.weaponShop)],
          ['Mecânico (80%)', money(profit * rules.weaponWorker)],
          ['Depósito no baú', money(w.buy * q + profit * rules.weaponShop)],
        ],
        money(w.sell * q),
        'Total da venda',
      );
    }
  }
  document.querySelector('#vehicle-select')?.addEventListener('change', (event) => {
    if (event.target.value === '') return;
    const vehicle = vehicles[Number(event.target.value)];
    document.querySelector('#vehicle').value = vehicle.name;
    document.querySelector('#market').value = vehicle.price;
    const holder = document.querySelector('.vehicle-image');
    holder.innerHTML = icon('car');
    if (vehicle.image) {
      const img = document.createElement('img');
      img.src = vehicle.image;
      img.alt = '';
      img.onerror = () => (holder.innerHTML = icon('car'));
      holder.replaceChildren(img);
    }
    update();
  });
  document.querySelectorAll('input, select').forEach((el) => el.addEventListener('input', update));
  update();
  const copySummary = async () => {
    if (!summary) return toast('Preencha os dados válidos primeiro.');
    try {
      await navigator.clipboard.writeText(summary);
      toast('Resumo copiado!');
    } catch {
      toast('Não foi possível copiar neste navegador.');
    }
  };
  document.querySelectorAll('[data-copy]').forEach((button) => button.addEventListener('click', copySummary));
}
window.addEventListener('hashchange', render);
render();
if ('serviceWorker' in navigator)
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
