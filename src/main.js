import { rules, weapons, vehicles, modules, money, repair, loan } from './data.js';
const app = document.querySelector('#app');
const state = { tab: 'guincho' };
let installPrompt = null;
const isInstalled = () =>
  window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS =
  /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const installControl = () =>
  `<div class="install-control" hidden><button class="install-button" type="button">↓ &nbsp; Instalar aplicativo</button><p class="install-help" hidden>No Safari, toque em Compartilhar e depois em Adicionar à Tela de Início.</p></div>`;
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
const nav = () =>
  modules
    .map(
      (m, i) =>
        `${i === 0 || modules[i - 1].group !== m.group ? `<div class="nav-group">${m.group}</div>` : ''}<a class="nav-link ${current() === m.id ? 'active' : ''}" href="#/${m.id}"><span class="nav-icon">${m.icon}</span><span>${m.name}</span>${m.pending ? '<span class="nav-dot"></span>' : ''}</a>`,
    )
    .join('');
const current = () => {
  const id = location.hash.slice(2).split('?')[0] || 'inicio';
  return modules.some((m) => m.id === id) ? id : 'inicio';
};
const header = (eyebrow, title, desc) =>
  `<div class="page-heading"><div><div class="eyebrow"><span></span>${eyebrow}</div><h1>${title}</h1><p>${desc}</p></div><div class="heading-mark">ATLAS <span>/</span> RP</div></div>`;
const card = (title, body, extra = '') =>
  `<section class="panel ${extra}"><div class="panel-title">${title}</div>${body}</section>`;
const input = (id, label, placeholder = '0', extra = '') =>
  `<label for="${id}">${label}</label><div class="input-wrap"><span>$</span><input id="${id}" type="number" inputmode="decimal" min="0" step="any" placeholder="${placeholder}" ${extra}></div>`;
const exempt = () =>
  `<label class="check"><input id="exempt" type="checkbox"> Atendimento a policial ou bombeiro <span>Isento de cobrança</span></label><p class="hint">Policiais e bombeiros não pagam por consertos, reboques, socorros ou uso da garagem. Doações são sempre voluntárias.</p>`;
const copy = () =>
  '<button class="button secondary" type="button" data-copy>⧉ &nbsp; Copiar resumo</button><span class="copy-feedback" role="status"></span>';
const notice = (text, kind = 'info') =>
  `<div class="notice ${kind}"><span>${kind === 'warning' ? '!' : 'i'}</span><p>${text}</p></div>`;
function home() {
  return `${header('CENTRAL DA MECÂNICA', 'Tudo para o seu<br><em>próximo serviço.</em>', 'Consultas e calculadoras para facilitar o dia a dia da Mecânica no Atlas RP.')}
<div class="hero"><div class="hero-copy"><div class="eyebrow light"><span></span> SEU PAINEL DE APOIO</div><h2>Menos contas.<br><em>Mais estrada.</em></h2><p>Informações da oficina em um só lugar, prontas para quando você precisar.</p><a class="button" href="#/consertos">Acessar consertos <b>↗</b></a></div><div class="hero-art"><div class="art-ring"></div><img src="./logo.png" alt="Logo da Mecânica Atlas RP"></div><div class="hero-index">01 / 07 &nbsp; • &nbsp; ATLAS RP</div></div>
<div class="section-heading"><div><div class="eyebrow"><span></span> FERRAMENTAS</div><h2>O que você precisa hoje?</h2><p>Escolha uma área para começar.</p></div><span class="section-count">07 MÓDULOS</span></div><div class="module-grid">${modules
    .slice(1)
    .map(
      (m, i) =>
        `<a href="#/${m.id}" class="module-card"><div class="card-top"><span class="module-icon">${m.icon}</span><span class="card-arrow">↗</span></div><div class="card-number">0${i + 1} / ${m.illegal ? 'RP FORA DA LEI' : 'OFICINA'}</div><h3>${m.name}</h3><p>${m.desc}</p><div class="card-bottom"><span class="status ${m.pending ? 'pending' : ''}">${m.pending ? 'EM CRIAÇÃO' : 'DISPONÍVEL'}</span></div></a>`,
    )
    .join(
      '',
    )}</div><div class="bottom-note"><span>✦</span><div><strong>Uma oficina, muitas histórias.</strong><p>Use as ferramentas com responsabilidade e respeite as regras do servidor.</p></div><span>ATLAS RP &nbsp; / &nbsp; MECÂNICA</span></div>`;
}
function repairs() {
  return `${header('OFICINA / 01', 'Consertos', 'Calcule o limite de cobrança e prepare o orçamento do atendimento.')}${notice('O catálogo oficial de veículos ainda não foi fornecido. Informe o valor de mercado manualmente para calcular o limite.')}
<div class="two-col">${card('Dados do atendimento', `<div class="vehicle-picker"><span class="vehicle-placeholder" aria-hidden="true">🚗</span><div><label for="vehicle-select">Selecionar veículo</label><select id="vehicle-select"><option value="">${vehicles.length ? 'Selecione um veículo' : 'Catálogo aguardando veículos'}</option>${vehicles.map((v, i) => `<option value="${i}">${esc(v.name)} — ${money(v.price)}</option>`).join('')}</select></div></div><p class="hint">${vehicles.length ? 'Selecione para preencher o nome e o valor automaticamente.' : 'Quando a lista oficial estiver disponível, os veículos aparecerão aqui.'}</p><label for="vehicle">Veículo <span class="optional">OPCIONAL</span></label><input id="vehicle" type="text" placeholder="Nome do veículo">${input('market', 'Valor de mercado do veículo')}${input('proposed', 'Valor avaliado para o reparo', '0', 'aria-describedby="proposed-warning"')}<p id="proposed-warning" class="field-warning" role="status"></p>${exempt()}`)}${card('Resumo do orçamento', `<div id="repair-result" class="result-empty">Informe o valor do veículo para começar.</div>${copy()}`)}</div>${card('Como funciona', `<div class="rule-grid"><div><strong>06%</strong><p>Limite do reparo sobre o valor do veículo.</p></div><div><strong>${money(rules.repairLabor)}</strong><p>Mão de obra fixa, cobrada separadamente.</p></div><div><strong>${money(rules.repairCap)}</strong><p>Teto total por conserto, incluindo mão de obra.</p></div></div><p class="hint">O limite é uma proteção, não uma meta. Avalie a gravidade e cobre um valor justo.</p>`)}`;
}
function towing() {
  return `${header('OFICINA / 03', 'Guincho e pátio', 'Informações para atendimento, recolhimento e desmanche.')}<div class="tabs">${[
    ['guincho', 'Guincho'],
    ['patio', 'Pátio'],
    ['desmanche', 'Desmanche'],
  ]
    .map(
      ([id, label]) =>
        `<button data-tab="${id}" class="${state.tab === id ? 'selected' : ''}">${label}</button>`,
    )
    .join(
      '',
    )}</div>${state.tab === 'guincho' ? `<div class="two-col">${card('Serviço de guincho', `<div class="line"><span>Deslocamento por chamado</span><strong>${money(rules.towCall)}</strong></div><label class="check"><input type="checkbox" id="tow-extra"> Reboque solicitado pelo cliente <span>+ ${money(rules.towExtra)}</span></label>${exempt()}<p class="hint">Conserto no local é calculado separadamente conforme as regras de consertos.</p>`)}${card('Total do atendimento', `<div id="tow-result"></div>${copy()}`)}</div>` : state.tab === 'patio' ? `${notice('A tabela de taxas de retirada por categoria ainda não foi fornecida. Não há cobrança por diária definida.')}${card('Procedimento de recolhimento', '<ol class="steps"><li>Verifique se o proprietário está por perto e permita que regularize a situação.</li><li>Recolha o veículo ao pátio e aplique a multa com /multar.</li><li>Avise o proprietário no chat global e registre o recolhimento no canal de serviços.</li><li>O prazo de 30 minutos reais começa no registro do recolhimento.</li></ol>')}` : `${notice('O desmanche só pode ser realizado após 30 minutos reais, contados a partir do registro do recolhimento.', 'warning')}${card('Desmanche', `<p>O valor obtido pertence integralmente ao mecânico que realizou o desmanche.</p><p class="hint">Não há fórmula ou tabela de valores definida para cálculo.</p>`)}`}`;
}
function garage() {
  return `${header('OFICINA / 04', 'Taxa de garagem', 'Acesso à garagem da Mecânica.')}<div class="two-col">${card('Abertura da garagem', `<div class="line"><span>Taxa por abertura</span><strong>${money(rules.garage)}</strong></div>${exempt()}`)}${card('Total do atendimento', `<div id="garage-result"></div>${copy()}`)}</div>${card('Orientações', '<ol class="steps"><li>Mantenha a garagem fechada quando não estiver em uso.</li><li>Após o pagamento ou confirmação de isenção, libere o acesso.</li><li>Ao finalizar o atendimento, feche a garagem novamente.</li></ol>')}`;
}
function loans() {
  return `${header('RP FORA DA LEI / 05', 'Empréstimos', 'Simule os valores e a divisão de um empréstimo no RP.')}<div class="two-col">${card('Dados da simulação', `${input('principal', 'Valor solicitado', '0', `max="${rules.loanMax}"`)}<label for="days">Prazo em dias corridos</label><input id="days" type="number" min="1" max="7" value="7"><label for="date">Data do empréstimo <span class="optional">OPCIONAL</span></label><input id="date" type="date"><p class="hint">Máximo de $ 500.000 por jogador, considerando todos os empréstimos, e prazo de até 7 dias reais.</p>`)}${card('Resumo da simulação', `<div id="loan-result" class="result-empty">Informe o valor solicitado para simular.</div>${copy()}`)}</div>${notice('Todo dinheiro deve sair e retornar pelo baú. Registre jogador, valores, prazo e responsável no canal; informe quando for quitado.')}`;
}
function arms() {
  return `${header('RP FORA DA LEI / 06', 'Armas curtas', 'Consulte os valores autorizados e simule a divisão de uma venda.')}<div class="two-col">${card('Simular negociação', `<label for="weapon">Arma</label><select id="weapon">${weapons.map((w, i) => `<option value="${i}">${w.name}</option>`).join('')}</select><label for="quantity">Quantidade</label><input id="quantity" type="number" min="1" max="20" value="1"><p class="hint">Máximo de 20 armas por negociação. A compra deve respeitar o valor máximo; o cálculo considera esse valor.</p>`)}${card('Resumo da venda', `<div id="weapon-result"></div>${copy()}`)}</div>${card('Tabela autorizada', `<div class="table-wrap"><table><thead><tr><th>ARMA</th><th>COMPRA MÁXIMA</th><th>VENDA</th></tr></thead><tbody>${weapons.map((w) => `<tr><td>${w.name}</td><td>${money(w.buy)}</td><td>${money(w.sell)}</td></tr>`).join('')}</tbody></table></div><p class="hint">Use o dinheiro e o estoque do baú. Registre arma, quantidade, valores e responsável. É proibido negociar armas não autorizadas ou usar o estoque para fins pessoais.</p>`)}`;
}
function pending(id) {
  const restricted = id === 'mercadorias';
  return `${header(restricted ? 'RP FORA DA LEI / 07' : 'OFICINA / 02', restricted ? 'Mercadorias restritas' : 'Customizações', restricted ? 'Informações sobre futuras atividades.' : 'Personalizações e modificações de veículos.')}${card('Em criação', `<div class="empty"><span>◈</span><h2>Este módulo está em desenvolvimento.</h2><p>${restricted ? 'A atividade ainda não está disponível. Até segunda ordem, nenhuma negociação de mercadorias restritas está autorizada pela Mecânica; aguardamos procedimentos e liberação pela Prefeitura.' : 'Os administradores ainda estão definindo os serviços e valores.'}</p></div>`)}`;
}
const hasTotal = (id) =>
  ['consertos', 'garagem', 'emprestimos', 'armas'].includes(id) ||
  (id === 'guincho' && state.tab === 'guincho');
const totalBar = () =>
  `<div class="total-bar"><div><span class="total-bar-label"></span><strong class="total-bar-value"></strong><span class="copy-feedback" role="status"></span></div><button class="button" type="button" data-copy>Copiar</button></div>`;
// O teclado virtual pode cobrir a página sem redimensioná-la; a barra do total sobe junto com ele.
function syncKeyboard() {
  const viewport = window.visualViewport;
  if (!viewport) return;
  const typing = document.activeElement?.matches('input:not([type=checkbox]), select');
  const open = typing && viewport.scale < 1.05 && window.innerHeight - viewport.height > 120;
  const covered = open ? Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop) : 0;
  document.documentElement.classList.toggle('keyboard-open', open);
  document.documentElement.style.setProperty('--keyboard', `${covered}px`);
}
function keepFieldVisible() {
  syncKeyboard();
  const bar = document.querySelector('.total-bar');
  if (!bar || !document.documentElement.classList.contains('keyboard-open')) return;
  const overlap =
    document.activeElement.getBoundingClientRect().bottom + 12 - bar.getBoundingClientRect().top;
  if (overlap > 0) window.scrollBy(0, overlap);
}
window.visualViewport?.addEventListener('resize', keepFieldVisible);
window.visualViewport?.addEventListener('scroll', syncKeyboard);
document.addEventListener('focusin', () => requestAnimationFrame(keepFieldVisible));
document.addEventListener('focusout', () => requestAnimationFrame(syncKeyboard));
function render() {
  const id = current(),
    m = modules.find((x) => x.id === id);
  app.innerHTML = `<div class="fiction">CONTEÚDO FICTÍCIO <span>•</span> SERVIDOR ATLAS RP</div>${m.illegal ? '<div class="illegal">⚠ &nbsp; RP FORA DA LEI: PARTICIPAÇÃO POR SUA CONTA E RISCO. VOCÊ PODE SER PRESO NO RP.</div>' : ''}<div class="shell"><aside class="sidebar"><a class="brand" href="#/inicio"><img src="./logo.png" alt=""><div><strong>ATLAS <span>RP</span></strong><small>CENTRAL DA MECÂNICA</small></div></a><div class="side-label">MENU DE NAVEGAÇÃO</div><nav>${nav()}</nav>${installControl()}<div class="side-footer"><span class="online-dot"></span><div><strong>Central de utilitários</strong><small>Feito para a comunidade</small></div></div></aside><div class="main"><div class="topbar"><div><span class="topbar-label">MECÂNICA ATLAS</span><span class="slash">/</span> ${m.name}</div><span class="topbar-right"><span class="online-dot"></span> CENTRAL DE UTILITÁRIOS</span></div><main>${id === 'inicio' ? home() : id === 'consertos' ? repairs() : id === 'guincho' ? towing() : id === 'garagem' ? garage() : id === 'emprestimos' ? loans() : id === 'armas' ? arms() : pending(id)}</main>${hasTotal(id) ? totalBar() : ''}<footer>ATLAS RP <span>·</span> CENTRAL DE UTILITÁRIOS <span> / </span> CONTEÚDO FICTÍCIO</footer></div></div><nav class="mobile-nav"><a href="#/inicio">⌂<small>Início</small></a><a href="#/consertos">⚒<small>Consertos</small></a><a href="#/guincho">↗<small>Guincho</small></a><a href="#/garagem">▣<small>Garagem</small></a><button id="menu-toggle">☰<small>Menu</small></button></nav><div class="mobile-menu" hidden><div class="mobile-menu-head">NAVEGAÇÃO <button id="menu-close">✕</button></div>${nav()}${installControl()}</div>`;
  bind(id);
  updateInstallControls();
  syncKeyboard();
  window.scrollTo(0, 0);
}
function bind(id) {
  document
    .querySelectorAll('.install-button')
    .forEach((button) => button.addEventListener('click', installApp));
  document
    .querySelector('#menu-toggle')
    ?.addEventListener('click', () => (document.querySelector('.mobile-menu').hidden = false));
  document
    .querySelector('#menu-close')
    ?.addEventListener('click', () => (document.querySelector('.mobile-menu').hidden = true));
  document.querySelectorAll('[data-tab]').forEach(
    (b) =>
      (b.onclick = () => {
        state.tab = b.dataset.tab;
        render();
      }),
  );
  let summary = '';
  const showTotal = (label, value) => {
    const bar = document.querySelector('.total-bar');
    if (!bar) return;
    bar.querySelector('.total-bar-label').textContent = label;
    bar.querySelector('.total-bar-value').textContent = value;
  };
  const warnProposed = (text) => {
    const warning = document.querySelector('#proposed-warning');
    if (warning && warning.textContent !== text) warning.textContent = text;
  };
  const val = (id) => Number(document.getElementById(id)?.value);
  const checked = (id) => document.getElementById(id)?.checked;
  const output = (id, rows, total, label = 'Total a cobrar') => {
    document.getElementById(id).innerHTML =
      rows.map(([a, b]) => `<div class="line"><span>${a}</span><strong>${b}</strong></div>`).join('') +
      `<div class="total"><span>${label}</span><strong>${total}</strong></div>`;
    summary =
      `ATLAS RP — ${mTitle()}\n\n` + rows.map(([a, b]) => `${a}: ${b}`).join('\n') + `\n${label}: ${total}`;
    showTotal(label, total);
  };
  const mTitle = () => modules.find((m) => m.id === id).name.toUpperCase();
  function update() {
    summary = '';
    showTotal('Preencha os dados', '—');
    document.querySelectorAll('.copy-feedback').forEach((el) => (el.textContent = ''));
    if (id === 'consertos') {
      let market = val('market'),
        p = val('proposed');
      if (!market || market < 0 || p < 0 || !Number.isFinite(market) || !Number.isFinite(p)) {
        document.querySelector('#repair-result').textContent = 'Informe valores válidos para calcular.';
        warnProposed('');
        return;
      }
      let r = repair(market, p, checked('exempt'));
      warnProposed(p > r.limit ? `Acima do limite: serão considerados ${money(r.limit)}.` : '');
      let rows = [
        ['Veículo', esc(document.querySelector('#vehicle').value || 'Não informado')],
        ['Valor de mercado', money(market)],
        ['Limite do reparo', money(r.limit)],
        ['Reparo considerado', money(Math.min(p, r.limit))],
        ['Mão de obra', money(rules.repairLabor)],
      ];
      if (checked('exempt')) rows.push(['Isenção', 'Policial ou bombeiro']);
      if (r.capped) rows.push(['Teto', 'Aplicado ao limite total']);
      output('repair-result', rows, money(r.total));
    }
    if (id === 'guincho' && state.tab === 'guincho') {
      let total = checked('exempt') ? 0 : rules.towCall + (checked('tow-extra') ? rules.towExtra : 0);
      output(
        'tow-result',
        [
          ['Deslocamento', money(rules.towCall)],
          ['Reboque', checked('tow-extra') ? money(rules.towExtra) : 'Não solicitado'],
          ...(checked('exempt') ? [['Isenção', 'Policial ou bombeiro']] : []),
        ],
        money(total),
      );
    }
    if (id === 'garagem')
      output(
        'garage-result',
        [
          ['Abertura', money(rules.garage)],
          ...(checked('exempt') ? [['Isenção', 'Policial ou bombeiro']] : []),
        ],
        money(checked('exempt') ? 0 : rules.garage),
      );
    if (id === 'emprestimos') {
      let p = val('principal'),
        d = val('days');
      if (
        !p ||
        p < 0 ||
        p > rules.loanMax ||
        !Number.isFinite(p) ||
        !Number.isInteger(d) ||
        d < 1 ||
        d > rules.loanDays
      ) {
        document.querySelector('#loan-result').textContent =
          'Informe um valor entre $ 1 e $ 500.000 e prazo de 1 a 7 dias.';
        return;
      }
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
      output('loan-result', rows, money(r.total), 'Total a receber');
    }
    if (id === 'armas') {
      let w = weapons[val('weapon')],
        q = val('quantity');
      if (!Number.isInteger(q) || q < 1 || q > rules.weaponLimit) {
        document.querySelector('#weapon-result').textContent = 'Informe uma quantidade inteira entre 1 e 20.';
        return;
      }
      let profit = (w.sell - w.buy) * q;
      output(
        'weapon-result',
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
    const icon = document.querySelector('.vehicle-placeholder');
    icon.textContent = '';
    if (vehicle.image) {
      const img = document.createElement('img');
      img.src = vehicle.image;
      img.alt = '';
      img.onerror = () => {
        icon.textContent = '🚗';
      };
      icon.append(img);
    } else icon.textContent = '🚗';
    update();
  });
  document.querySelectorAll('input, select').forEach((el) => el.addEventListener('input', update));
  update();
  const copySummary = async () => {
    const feedback = (text) =>
      document.querySelectorAll('.copy-feedback').forEach((el) => (el.textContent = text));
    if (!summary) return feedback('Preencha os dados válidos primeiro.');
    try {
      await navigator.clipboard.writeText(
        summary.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>'),
      );
      feedback('Resumo copiado!');
    } catch {
      feedback('Não foi possível copiar neste navegador.');
    }
  };
  document.querySelectorAll('[data-copy]').forEach((button) => button.addEventListener('click', copySummary));
}
window.addEventListener('hashchange', render);
render();
if ('serviceWorker' in navigator)
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
