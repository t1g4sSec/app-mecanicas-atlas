import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createApiClient, ApiError, newOperationKey} from './api.js';

test('cliente envia sessão atual e mantém chave em repetição', async () => {
  let token = 'primeiro'; const calls = [];
  const api = createApiClient({baseUrl:'https://api.test', getToken:() => token, fetchImpl:async (url, options) => { calls.push({url, options}); return new Response('{"ok":true}'); }});
  const operationKey = newOperationKey();
  await api('/operacao', {method:'POST', data:{valor:100}, operationKey});
  token = 'segundo';
  await api('/operacao', {method:'POST', data:{valor:100}, operationKey});
  assert.equal(calls[0].options.headers.Authorization, 'Bearer primeiro');
  assert.equal(calls[1].options.headers.Authorization, 'Bearer segundo');
  assert.equal(calls[1].options.headers['Idempotency-Key'], operationKey);
  assert.deepEqual(JSON.parse(calls[0].options.body), {valor:100});
  assert.equal(calls[0].options.cache, 'no-store');
});

test('cliente distingue resposta de erro, resposta inválida e falha de rede', async () => {
  const api = createApiClient({fetchImpl:async () => new Response('{"error":"Sem permissão"}', {status:403})});
  await assert.rejects(api('/'), error => error instanceof ApiError && error.status === 403 && error.message === 'Sem permissão');
  const invalid = createApiClient({fetchImpl:async () => new Response('erro', {status:502})});
  await assert.rejects(invalid('/'), error => error instanceof ApiError && error.status === 502);
  const offline = createApiClient({fetchImpl:async () => { throw new TypeError('offline'); }});
  await assert.rejects(offline('/'), TypeError);
});

test('confirmação reutiliza a chave e os dados originais', async () => {
  const {createConfirmedRequest} = await import('./api.js');
  const calls = [], data = {valor:100};
  const request = createConfirmedRequest(async (path, options) => calls.push({path, ...options}), '/test', data);
  data.valor = 200;
  await request.send(); await request.send(); await request.check();
  assert.equal(calls[0].operationKey, calls[1].operationKey);
  assert.equal(calls[0].data.valor, 100);
  assert.equal(calls[2].path, `/operations/${request.operationKey}`);
});

test('atualização antiga não substitui dados recentes ou tela fechada', async () => {
  const {createSharedLoader} = await import('./api.js');
  const states = [], pending = [];
  const loader = createSharedLoader(() => new Promise(resolve => pending.push(resolve)), state => states.push(state));
  const first = loader.refresh(), second = loader.refresh();
  pending[1]('novo'); await second; pending[0]('antigo'); await first;
  assert.deepEqual(states.at(-1), {status:'ready', data:'novo'});
  const third = loader.refresh(); loader.close(); pending[2]('ignorado'); await third;
  assert.equal(states.at(-1).status, 'loading');
});
