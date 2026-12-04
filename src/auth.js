import {ApiError, createApiClient, newOperationKey} from './api.js';
const TOKEN_KEY = 'atlas-session';
let token = sessionStorage.getItem(TOKEN_KEY);
let user;
export const getCurrentUser = () => user;
export async function refreshCurrentUser() { user = (await api('/me')).user; return user; }
const app = document.querySelector('#app');

const api = createApiClient({getToken: () => token});


const candidateQuestions = [
  ['personality', 'Como você descreveria a personalidade do seu personagem?'],
  ['schedule', 'Quais dias e horários você costuma jogar?'],
  ['helicopter', 'Sabe pilotar helicóptero? Caso não saiba, faremos um treinamento.', ['Sim', 'Não']],
  ['teamwork', 'Trabalha bem em equipe?', ['Sim', 'Não, prefiro agir solo', 'Parcialmente']],
  ['orders', 'Você aceita ordens cegamente?', ['Sim, prefiro não questionar', 'Quando identifico algo errado, prefiro argumentar', 'Não aceito ordens']],
  ['disagreement', 'Caso discorde de uma decisão da gerência ou de uma ordem que considere errada, como você agiria?', ['Argumento explicando o motivo de discordar', 'Aceito, pois não vale a pena discutir', 'Bato de frente']],
  ['colleague', 'Caso algum colega seu faça algo de errado que prejudique a mecânica no geral, você:', ['Acoberto, cada um com seus problemas', 'Dou um prazo para ele falar com a gerência; caso contrário, eu falo', 'Falo com a gerência direto', 'Honestamente não sei, avalio individualmente']],
  ['help', 'Em relação a pedir ajuda:', ['Peço sempre que necessário', 'Consigo pedir ajuda, mas evito', 'Não consigo pedir ajuda']],
  ['injustice', 'Caso aconteça alguma injustiça com algum mecânico, você prefere:', ['Ficar neutro', 'Apoiar o mecânico independentemente do caso', 'Apoiar o mecânico, caso julgue que ele está certo']],
  ['roleplay', 'Você entende que a mecânica é parada, tranquila e o maior foco é o RP?', ['Sim', 'Não']],
  ['pay', 'Você entende que a liderança sempre irá buscar formas de remunerar (extras) e recompensar seus serviços, mas pode acontecer de sua única remuneração ser o salário + mão de obra ganha?', ['Sim, compreendo', 'Não acho justo']],
  ['conflict', 'Caso você tenha algum desentendimento com a polícia, bombeiros, prefeitura ou facção, você prefere:', ['Apoio da liderança para intermediar a situação', 'Agir por conta', 'Tocar o terror no Discord']],
  ['customer', 'Caso um cliente te trate mal, como você agiria?'],
  ['civilian', 'Caso você visse um civil com fome ou a pé em um lugar remoto, e você tem alimentos e espaço no veículo, como agiria?'],
  ['city_rules', 'Você declara ter lido as regras da cidade e estar ciente delas?', ['Sim', 'Não']],
  ['mechanic_rules', 'Você se compromete a ler as regras da mecânica (terá acesso ao ingressar) e entende que elas não se sobrepõem às regras da cidade em caso de duplicidade?', ['Sim', 'Não']],
  ['conduct', 'Você declara conformidade e aceitação de que, caso tenha algum desvio de conduta, uso indevido dos equipamentos internos e desrespeito e abuso com os civis, será demitido da mecânica, podendo recorrer em no máximo 5 dias via Discord?', ['Sim, declaro que aceito', 'Não, discordo']],
];

// Pontuação por alternativa, na mesma ordem apresentada em candidateQuestions.
const candidateScores = {
  helicopter: [2, 1], teamwork: [2, 0, 1], orders: [1, 2, 0],
  disagreement: [2, 1, 0], colleague: [0, 2, 2, 1], help: [2, 1, 0],
  injustice: [0, 1, 2], roleplay: [2, 0], pay: [2, 0], conflict: [2, 1, 0],
  city_rules: [2, 0], mechanic_rules: [2, 0], conduct: [2, 0],
};
function scoreCandidateAnswer(key, answer, options) {
  const index = options?.indexOf(answer) ?? -1;
  return index >= 0 ? candidateScores[key]?.[index] : undefined;
}

function candidateQuestionFields(keys) {
  return candidateQuestions.filter(([key]) => keys.includes(key)).map(([key, question, options]) => options
    ? `<label>${question}<select name="${key}" required><option value="">Selecione uma opção</option>${options.map(option => `<option>${option}</option>`).join('')}</select>${key === 'city_rules' ? '<a href="https://discord.com/channels/1569171803346042993/1569180744612323399" target="_blank" rel="noopener noreferrer">Consultar regras da cidade no Discord</a>' : ''}</label>`
    : `<label>${question}<textarea name="${key}" required maxlength="1000" rows="3"></textarea></label>`).join('');
}

function login(openApplication = false) {
  return new Promise(resolve => {
    const backToLogin = () => {
      if (openApplication) {
        const url = new URL(location.href); url.searchParams.delete('candidatura');
        history.replaceState(null, '', url.pathname + url.search + url.hash);
      }
      if (openApplication && token) resolve(); else showLogin();
    };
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
      const days = ['Segunda-feira','Terça-feira','Quarta-feira','Quinta-feira','Sexta-feira','Sábado','Domingo'];
      app.innerHTML = `<main class="auth-page"><section class="auth-card candidate-form"><h1>Candidate-se</h1><p>As perguntas identificam seu perfil e, individualmente, não são eliminatórias.</p><div class="candidate-progress"><div><span id="candidate-step"></span><span id="candidate-percent">0% concluído</span></div><progress id="candidate-progress" max="100" value="0" aria-label="Conclusão da candidatura"></progress></div><form id="candidate-form" novalidate><section class="candidate-page"><h2>Identificação</h2><label>Idade<input name="age" type="number" required min="1" max="120"></label><label>Nome in game<input name="name" required minlength="2" maxlength="100" autocomplete="off"></label><label>UUID no jogo (opcional)<input name="passport" maxlength="40" autocomplete="off"></label><label>Discord<input name="discord" required minlength="2" maxlength="100" autocomplete="off"></label></section><section class="candidate-page" hidden><h2>Seu personagem e disponibilidade</h2>${candidateQuestionFields(['personality'])}<fieldset class="candidate-days"><legend>Quais dias você costuma jogar?</legend><div>${days.map(day => `<label><input type="checkbox" name="days" value="${day}"> ${day}</label>`).join('')}</div></fieldset><label>Quais horários você costuma jogar?<input name="schedule" required maxlength="1000" autocomplete="off"></label>${candidateQuestionFields(['helicopter'])}</section><section class="candidate-page" hidden><h2>Equipe e decisões</h2>${candidateQuestionFields(['teamwork','orders','disagreement','colleague'])}</section><section class="candidate-page" hidden><h2>Convivência e expectativas</h2>${candidateQuestionFields(['help','injustice','roleplay','pay'])}</section><section class="candidate-page" hidden><h2>Situações no RP</h2>${candidateQuestionFields(['conflict','customer','civilian'])}</section><section class="candidate-page" hidden><h2>Declarações</h2>${candidateQuestionFields(['city_rules','mechanic_rules','conduct'])}</section><p class="auth-message" role="status"></p><div class="candidate-navigation"><button class="button secondary" id="candidate-previous" type="button">Anterior</button><button class="button" id="candidate-next" type="button">Próximo</button><button class="button" id="candidate-submit" type="submit" hidden>Enviar candidatura</button></div><button class="button secondary" id="candidate-back" type="button">Voltar ao login</button></form></section></main>`;
      app.querySelector('#candidate-back').onclick = backToLogin;
      const form = app.querySelector('#candidate-form');
      const pages = [...form.querySelectorAll('.candidate-page')];
      const previous = form.querySelector('#candidate-previous');
      const next = form.querySelector('#candidate-next');
      const submit = form.querySelector('#candidate-submit');
      const message = form.querySelector('.auth-message');
      let pageIndex = 0;
      const selectedDays = () => [...form.querySelectorAll('[name=days]:checked')].map(input => input.value);
      function updateProgress() {
        const fields = [...form.querySelectorAll('[required]')];
        const complete = fields.filter(field => field.value.trim() && field.checkValidity()).length + (selectedDays().length ? 1 : 0);
        const percent = Math.round(100 * complete / (fields.length + 1));
        app.querySelector('#candidate-progress').value = percent;
        app.querySelector('#candidate-percent').textContent = `${percent}% concluído`;
      }
      function showPage(index) {
        pageIndex = index;
        pages.forEach((page, i) => { page.hidden = i !== index; });
        previous.hidden = index === 0; next.hidden = index === pages.length - 1; submit.hidden = index !== pages.length - 1;
        app.querySelector('#candidate-step').textContent = `Página ${index + 1} de ${pages.length}`;
        message.textContent = '';
        window.scrollTo(0, 0);
      }
      function validPage(index) {
        for (const field of pages[index].querySelectorAll('[required]')) {
          if (!field.value.trim() || !field.checkValidity()) { field.reportValidity(); field.focus(); return false; }
        }
        if (index === 1 && !selectedDays().length) { message.textContent = 'Selecione pelo menos um dia em que costuma jogar.'; pages[index].querySelector('[name=days]').focus(); return false; }
        return true;
      }
      previous.onclick = () => showPage(pageIndex - 1);
      next.onclick = () => { if (validPage(pageIndex)) showPage(pageIndex + 1); };
      form.addEventListener('input', updateProgress);
      form.addEventListener('change', updateProgress);
      showPage(0); updateProgress();
      form.onsubmit = async event => {
        event.preventDefault();
        for (let i = 0; i < pages.length; i++) { if (i !== pageIndex) { pages[i].hidden = false; const valid = validPage(i); pages[i].hidden = true; if (!valid) { showPage(i); validPage(i); return; } } else if (!validPage(i)) return; }
        const button = submit;
        button.disabled = true; message.textContent = 'Enviando…';
        try {
          await api('/candidates',{method:'POST',data:{id,name:form.elements.name.value,passport:form.elements.passport.value,discord:form.elements.discord.value,introduction:JSON.stringify({version:2,age:form.elements.age.value,answers:Object.fromEntries(candidateQuestions.map(([key]) => [key,key === 'schedule' ? `${selectedDays().join(', ')} · ${form.elements.schedule.value.trim()}` : form.elements[key].value.trim()]))})}});
          form.replaceChildren(); const text = document.createElement('p'); text.setAttribute('role','status'); text.textContent = 'Candidatura enviada! A gerência vai analisar suas informações.'; form.append(text);
          const back = document.createElement('button'); back.type = 'button'; back.className = 'button secondary'; back.textContent = 'Voltar ao login'; back.onclick = backToLogin; form.append(back);
        } catch (error) { message.textContent = error instanceof TypeError ? 'Não foi possível conectar. Confira sua internet e tente novamente.' : error.message; button.disabled = false; }
      };
    }
    if (openApplication) showApplication(); else showLogin();
  });
}

function showPendingRoleForUser(container) {
  const key = `atlas-role-pending-${user.id}`;
  let pending;
  try { pending = JSON.parse(localStorage.getItem(key) || 'null'); } catch { return; }
  if (!pending) return;
  const note = document.createElement('p'); note.textContent = 'Há uma mudança de cargo com resultado incerto.';
  const status = document.createElement('p'); status.setAttribute('role','status');
  const check = document.createElement('button'); check.type = 'button'; check.className = 'button secondary'; check.textContent = 'Consultar resultado';
  const retry = document.createElement('button'); retry.type = 'button'; retry.className = 'button secondary'; retry.textContent = 'Repetir operação';
  const done = () => { localStorage.removeItem(key); location.reload(); };
  check.onclick = async () => { try { await api(`/operations/${pending.key}`); done(); } catch (error) { status.textContent = error instanceof ApiError && error.status === 404 ? 'Operação ainda não encontrada. Consulte novamente ou repita com a mesma chave.' : 'Não foi possível consultar.'; } };
  retry.onclick = async () => { try { await api(`/users/${pending.userId}/role`, {method:'POST',data:{role:pending.role},operationKey:pending.key}); done(); } catch (error) { status.textContent = error.message || 'Não foi possível consultar.'; } };
  container.append(note,check,retry,status);
}

async function accounts(dialog) {
  const contents = dialog.querySelector('.account-content');
  contents.innerHTML = `<h2>Usuários</h2><p>Crie o convite e envie o link para a pessoa definir a própria senha. Para nomear outro dono, primeiro crie e ative a conta, depois altere o cargo.</p><form id="create-user"><label>Usuário<input name="username" required pattern="[a-z0-9._-]{3,32}" autocomplete="off"></label><label>Perfil<select name="role"><option value="mechanic">Mecânico</option><option value="assistant">Auxiliar</option>${user.role === 'owner' ? '<option value="manager">Gerente</option>' : ''}</select></label><button class="button" type="submit">Criar convite</button></form><p class="auth-message" role="status"></p><div class="generated-link"></div><div class="role-pending" hidden><p>Há uma mudança de cargo com resultado incerto.</p><button class="button secondary" type="button" data-role-check>Consultar resultado</button> <button class="button secondary" type="button" data-role-retry>Repetir operação</button></div><div class="account-list"></div><h3>Recuperações de acesso</h3><div class="reset-list"></div>`;
  const message = contents.querySelector('.auth-message');
  const list = contents.querySelector('.account-list');
  const pendingKey = `atlas-role-pending-${user.id}`, pendingBox = contents.querySelector('.role-pending');
  let pendingRole;
  try { pendingRole = JSON.parse(localStorage.getItem(pendingKey) || 'null'); } catch { message.textContent = 'Não foi possível ler a operação pendente.'; return; }
  const updatePending = () => { pendingBox.hidden = !pendingRole; };
  const clearPending = () => { localStorage.removeItem(pendingKey); pendingRole = null; updatePending(); };
  async function sendRole() {
    if (!pendingRole) return;
    const operation = pendingRole;
    try {
      await api(`/users/${operation.userId}/role`, {method:'POST',data:{role:operation.role},operationKey:operation.key});
      clearPending();
      if (operation.userId === user.id) { location.reload(); return; }
      message.textContent = 'Cargo alterado.'; await refresh();
    } catch (error) {
      if (error instanceof ApiError && error.status >= 400 && error.status < 500 && ![408,429].includes(error.status)) { clearPending(); message.textContent = error.message; }
      else message.textContent = 'Resultado incerto. Consulte ou repita a operação com a mesma chave.';
    }
  }
  contents.querySelector('[data-role-retry]').onclick = sendRole;
  contents.querySelector('[data-role-check]').onclick = async () => {
    if (!pendingRole) return;
    try { const own = pendingRole.userId === user.id; await api(`/operations/${pendingRole.key}`); clearPending(); if (own) { location.reload(); return; } message.textContent = 'Cargo alterado.'; await refresh(); }
    catch (error) { message.textContent = error instanceof ApiError && error.status === 404 ? 'Operação ainda não encontrada. Consulte novamente ou repita com a mesma chave.' : 'Não foi possível consultar a operação.'; }
  };
  updatePending();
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
      label.textContent = `${item.username} · ${{owner:'Dono', manager:'Gerente', mechanic:'Mecânico', assistant:'Auxiliar'}[item.role]}${item.pending ? ' · Convite pendente' : item.active ? '' : ' · Desativado'}`;
      row.append(label);
      if (item.active && (user.role === 'owner' || ['mechanic','assistant'].includes(item.role))) {
        const reset = document.createElement('button'); reset.type = 'button'; reset.className = 'button secondary'; reset.textContent = 'Recuperar senha';
        reset.onclick = async () => { if (!confirm(`Iniciar recuperação de ${item.username}? O link ficará disponível em 10 minutos ou após confirmação da pessoa.`)) return; try { await api(`/users/${item.id}/reset-request`,{method:'POST'}); message.textContent = 'Solicitação registrada. Aguarde 10 minutos ou a confirmação da pessoa.'; await refreshResets(); } catch (error) { message.textContent = error.message; } };
        const actions = document.createElement('div'); actions.className = 'account-actions'; actions.append(reset);
        if (item.role !== 'owner') {
          const disable = document.createElement('button'); disable.type = 'button'; disable.className = 'button secondary'; disable.textContent = 'Desativar';
          disable.onclick = async () => { if (!confirm(`Desativar ${item.username}?`)) return; try { await api(`/users/${item.id}/disable`,{method:'POST'}); await refresh(); } catch (error) { message.textContent = error.message; } };
          actions.append(disable);
        }
        const roleSelect = document.createElement('select'); roleSelect.setAttribute('aria-label',`Cargo de ${item.username}`);
        const options = user.role === 'owner' ? ['owner','manager','mechanic','assistant'] : ['mechanic','assistant'];
        const labels = {owner:'Dono',manager:'Gerente',mechanic:'Mecânico',assistant:'Auxiliar'};
        for (const role of options) { const option = document.createElement('option'); option.value = role; option.textContent = labels[role]; roleSelect.append(option); }
        roleSelect.value = item.role;
        const changeRole = document.createElement('button'); changeRole.type = 'button'; changeRole.className = 'button secondary'; changeRole.textContent = 'Alterar cargo';
        changeRole.onclick = () => {
          const role = roleSelect.value;
          if (pendingRole) { message.textContent = 'Resolva primeiro a mudança de cargo pendente.'; return; }
          if (role === item.role) { message.textContent = 'Selecione um cargo diferente.'; return; }
          if (!confirm(`Alterar o cargo de ${item.username} de ${labels[item.role]} para ${labels[role]}?`)) return;
          pendingRole = {userId:item.id,role,key:newOperationKey()};
          try { localStorage.setItem(pendingKey,JSON.stringify(pendingRole)); } catch { pendingRole = null; message.textContent = 'Não foi possível guardar a operação; nada foi enviado.'; return; }
          updatePending(); sendRole();
        };
        actions.append(roleSelect,changeRole);
        row.append(actions);
      } else if (item.pending && (user.role === 'owner' || ['mechanic','assistant'].includes(item.role))) {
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

async function candidates(dialog, selectedId = null) {
  const content = dialog.querySelector('.candidate-content');
  content.replaceChildren();
  const message = document.createElement('p'); message.setAttribute('role','status'); message.textContent = 'Carregando candidaturas…'; content.append(message);
  try {
    const result = await api('/candidates');
    message.textContent = result.candidates.length ? (selectedId ? '' : 'Selecione uma candidatura para ver os detalhes.') : 'Ainda não há candidaturas.';
    const list = document.createElement('div'); list.className = 'candidate-list'; content.append(list);
    const statuses = {pending:'Em análise', approved:'Aprovado', rejected:'Reprovado'};
    if (selectedId) {
      const back = document.createElement('button'); back.type = 'button'; back.className = 'button secondary'; back.textContent = 'Voltar à lista';
      back.onclick = () => candidates(dialog); content.insertBefore(back, list);
    }
    for (const candidate of result.candidates) {
      if (selectedId && candidate.id !== selectedId) continue;
      if (!selectedId) {
        let age;
        try { age = JSON.parse(candidate.introduction)?.age; } catch { /* Candidatura antiga. */ }
        const row = document.createElement('button'); row.type = 'button'; row.className = 'candidate-list-item';
        const name = document.createElement('strong'); name.textContent = candidate.name;
        const info = document.createElement('span'); info.textContent = `Idade: ${age || 'Não informada'} · Discord: ${candidate.discord} · Situação: ${statuses[candidate.status] || 'Não informada'}`;
        row.append(name, info); row.onclick = () => candidates(dialog, candidate.id); list.append(row); continue;
      }
      const card = document.createElement('article'); card.className = 'candidate-card';
      let questionnaire;
      try { questionnaire = JSON.parse(candidate.introduction); } catch { /* Candidaturas anteriores usam texto livre. */ }
      const header = document.createElement('header'); header.className = 'candidate-profile';
      const title = document.createElement('h3'); title.textContent = candidate.name;
      const state = document.createElement('span'); state.className = `candidate-status candidate-status--${candidate.status}`; state.textContent = statuses[candidate.status] || 'Não informada';
      header.append(title, state); card.append(header);
      const facts = document.createElement('dl'); facts.className = 'candidate-facts';
      const factsData = [['Idade', questionnaire?.age || 'Não informada'], ['Discord', candidate.discord], [questionnaire?.version === 2 ? 'UUID no jogo' : 'Identificação no jogo', candidate.passport || 'Não informado'], ['Enviada em', new Date(candidate.created_at).toLocaleString('pt-BR')]];
      for (const [name, value] of factsData) {
        const item = document.createElement('div'); const term = document.createElement('dt'); const definition = document.createElement('dd');
        term.textContent = name; definition.textContent = value; item.append(term, definition); facts.append(item);
      }
      card.append(facts);
      if ([1, 2].includes(questionnaire?.version) && questionnaire.answers) {
        const graded = candidateQuestions.filter(([key]) => candidateScores[key]);
        const openKeys = ['personality','customer','civilian'];
        const manual = questionnaire.manualScores || {};
        const scored = graded.map(([key, , options]) => scoreCandidateAnswer(key, questionnaire.answers[key], options)).filter(value => value !== undefined);
        const manualScored = openKeys.map(key => manual[key]).filter(value => [0,1,2].includes(value));
        const allScored = scored.length === graded.length && manualScored.length === openKeys.length;
        const points = [...scored, ...manualScored].reduce((total, value) => total + value, 0);
        const overview = document.createElement('section'); overview.className = 'candidate-overview';
        const overviewHeading = document.createElement('h4'); overviewHeading.textContent = 'Avaliação'; overview.append(overviewHeading);
        const summary = document.createElement('p'); summary.className = 'candidate-score-summary';
        summary.textContent = allScored ? `Nota final: ${points} de ${(graded.length + openKeys.length) * 2} pontos` : `Avaliação incompleta: ${points} pontos · ${scored.length + manualScored.length} de ${graded.length + openKeys.length} respostas avaliadas`;
        overview.append(summary);
        if (allScored) {
          const recommendation = document.createElement('p'); recommendation.className = `candidate-recommendation candidate-recommendation--${points >= 24 ? 'positive' : points >= 16 ? 'caution' : 'negative'}`;
          recommendation.textContent = `Pré-análise: ${points >= 24 ? 'Recomendado aprovação' : points >= 16 ? 'Recomendado aprovação com ressalvas' : 'Recomendado não aprovar'}`;
          overview.append(recommendation);
          const ranges = document.createElement('p'); ranges.textContent = 'Faixas: 0–15 não aprovar · 16–23 aprovação com ressalvas · 24–32 aprovação. A decisão final cabe à gerência.'; overview.append(ranges);
        }
        const explanation = document.createElement('p'); explanation.textContent = '0 = muito negativo · 1 = aceitável · 2 = ideal. Nenhuma resposta é eliminatória isoladamente.'; overview.append(explanation); card.append(overview);
        const inputs = {};
        const groups = [
          ['Personagem e disponibilidade', ['personality','schedule','helicopter']],
          ['Equipe e decisões', ['teamwork','orders','disagreement','colleague']],
          ['Convivência e expectativas', ['help','injustice','roleplay','pay']],
          ['Situações no RP', ['conflict','customer','civilian']],
          ['Declarações', ['city_rules','mechanic_rules','conduct']],
        ];
        for (const [groupTitle, keys] of groups) {
          const section = document.createElement('section'); section.className = 'candidate-answer-group';
          const heading = document.createElement('h4'); heading.textContent = groupTitle; section.append(heading);
        for (const [key, question, options] of candidateQuestions.filter(([key]) => keys.includes(key))) {
          const answerCard = document.createElement('div'); answerCard.className = 'candidate-answer';
          const detail = document.createElement('div'); detail.className = 'candidate-text';
          const label = document.createElement('p'); label.className = 'candidate-question'; label.textContent = question;
          const answer = document.createElement('p'); answer.className = 'candidate-response'; answer.textContent = questionnaire.answers[key] || 'Não informado';
          detail.append(label, answer);
          if (candidateScores[key]) {
            const score = scoreCandidateAnswer(key, questionnaire.answers[key], options);
            const badge = document.createElement('span'); badge.className = 'candidate-score';
            badge.textContent = score === undefined ? 'Sem pontuação' : `${score} ${score === 1 ? 'ponto' : 'pontos'}`;
            detail.append(badge);
          }
          answerCard.append(detail);
          if (openKeys.includes(key)) {
            const gradeLabel = document.createElement('label'); gradeLabel.className = 'candidate-manual-score';
            gradeLabel.textContent = `Nota para: ${question}`;
            const select = document.createElement('select');
            for (const [value, text] of [['','Não avaliada'],['0','0 — Muito negativo'],['1','1 — Aceitável'],['2','2 — Ideal']]) {
              const option = document.createElement('option'); option.value = value; option.textContent = text; select.append(option);
            }
            if ([0,1,2].includes(manual[key])) select.value = String(manual[key]);
            gradeLabel.append(select); answerCard.append(gradeLabel); inputs[key] = select;
          }
          section.append(answerCard);
        }
        card.append(section);
        }
        const save = document.createElement('button'); save.type = 'button'; save.className = 'button secondary candidate-save-scores'; save.textContent = 'Salvar notas';
        const scoreMessage = document.createElement('p'); scoreMessage.setAttribute('role', 'status');
        save.onclick = async () => {
          save.disabled = true; scoreMessage.textContent = 'Salvando notas…';
          const scores = Object.fromEntries(Object.entries(inputs).filter(([, input]) => input.value !== '').map(([key, input]) => [key, Number(input.value)]));
          try { await api(`/candidates/${candidate.id}/scores`, {method:'POST', data:{scores}}); await candidates(dialog, candidate.id); }
          catch (error) { scoreMessage.textContent = error.message; save.disabled = false; }
        };
        card.append(save, scoreMessage);
      } else {
        const intro = document.createElement('p'); intro.className = 'candidate-text'; intro.textContent = candidate.introduction; card.append(intro);
      }
      if (candidate.reviewer) { const reviewer = document.createElement('p'); reviewer.className = 'candidate-reviewer'; reviewer.textContent = `Avaliado por ${candidate.reviewer}`; card.append(reviewer); }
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
  const directApplication = new URLSearchParams(location.search).get('candidatura') === '1';
  if (directApplication) {
    await login(true);
    const url = new URL(location.href);
    url.searchParams.delete('candidatura');
    history.replaceState(null, '', url.pathname + url.search + url.hash);
  }
  if (location.hash.startsWith('#/definir-senha?')) {
    const raw = new URLSearchParams(location.hash.split('?')[1]).get('token');
    history.replaceState(null, '', location.pathname + location.search);
    if (raw && /^[a-f0-9]{64}$/.test(raw)) { await usePasswordLink(raw); token = null; sessionStorage.removeItem(TOKEN_KEY); }
  }
  while (token && !user) {
    try { user = (await api('/me')).user; }
    catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        token = null; sessionStorage.removeItem(TOKEN_KEY); break;
      }
      app.innerHTML = `<main class="auth-page"><section class="auth-card"><h1>Conexão indisponível</h1><p>Não foi possível validar sua sessão. Confira sua conexão e tente novamente.</p><button class="button" type="button" id="retry-session">Tentar novamente</button><button class="button secondary" type="button" id="forget-session">Entrar com outra conta</button></section></main>`;
      await new Promise(resolve => {
        app.querySelector('#retry-session').onclick = resolve;
        app.querySelector('#forget-session').onclick = () => { token = null; sessionStorage.removeItem(TOKEN_KEY); resolve(); };
      });
    }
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
    if (['owner','manager'].includes(user.role)) accounts(dialog); else { const content = dialog.querySelector('.account-content'); content.replaceChildren(); showPendingRoleForUser(content); }
    dialog.showModal();
  });
  watchPasswordResets();
}
window.addEventListener('hashchange', () => { if (location.hash.startsWith('#/definir-senha?')) location.reload(); });
start();
