// Cliente compartilhado pelas telas autenticadas. Uma chave deve ser mantida
// durante todas as tentativas da mesma operação confirmada pelo usuário.
export const API = 'https://atlas-rp-api.atlas-mecanica-rp.workers.dev';

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export function createApiClient({baseUrl = API, getToken, fetchImpl = globalThis.fetch} = {}) {
  return async function api(path, options = {}) {
    const token = getToken?.();
    const headers = {
      ...(token ? {Authorization: `Bearer ${token}`} : {}),
      ...(options.data !== undefined ? {'Content-Type':'application/json'} : {}),
      ...(options.operationKey ? {'Idempotency-Key':options.operationKey} : {}),
    };
    const response = await fetchImpl(baseUrl + path, {
      method: options.method || 'GET', headers,
      body: options.data !== undefined ? JSON.stringify(options.data) : undefined,
      cache: 'no-store',
    });
    let data;
    try { data = await response.json(); }
    catch { throw new ApiError('Resposta inválida do servidor. Confira o resultado antes de tentar novamente.', response.status); }
    if (!response.ok) throw new ApiError(data?.error || 'Não foi possível concluir a operação.', response.status);
    return data;
  };
}

export const newOperationKey = () => crypto.randomUUID();

// A tela mantém a mesma instância enquanto consulta ou repete uma confirmação.
export function createConfirmedRequest(api, path, data) {
  const operationKey = newOperationKey();
  const body = structuredClone(data);
  return {operationKey, send: () => api(path, {method:'POST', data:body, operationKey}), check: () => api(`/operations/${operationKey}`)};
}

// Somente o resultado mais recente pode atualizar uma tela ainda aberta.
export function createSharedLoader(load, onState) {
  let generation = 0;
  return {
    async refresh() {
      const current = ++generation;
      onState({status:'loading'});
      try {
        const data = await load();
        if (generation === current) onState({status:'ready', data});
      } catch (error) {
        if (generation === current) onState({status:'error', error});
      }
    },
    close() { generation++; },
  };
}
