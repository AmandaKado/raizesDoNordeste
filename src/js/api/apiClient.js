const DEFAULT_BASE_URL = 'http://localhost:3000';
const TOKEN_STORAGE_KEY = 'raizes_nordeste_token';

function normalizeBaseUrl(baseUrl) {
  return String(baseUrl || DEFAULT_BASE_URL).replace(/\/+$/, '');
}

export function getAuthToken() {
  if (typeof window === 'undefined' || !window.localStorage) {
    return null;
  }
  return window.localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setAuthToken(token) {
  if (typeof window === 'undefined' || !window.localStorage) {
    return;
  }
  if (token) {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

export class ApiClientError extends Error {
  constructor(
    message,
    { status = 500, code = 'API_ERROR', details = null } = {},
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function createApiClient(baseUrl = DEFAULT_BASE_URL) {
  const rootUrl = normalizeBaseUrl(baseUrl);

  async function request(path, options = {}) {
    const { method = 'GET', body, token, headers = {} } = options;
    const url = `${rootUrl}${path.startsWith('/') ? path : `/${path}`}`;

    const resolvedToken = token !== undefined ? token : getAuthToken();
    const finalHeaders = {
      Accept: 'application/json',
      ...headers,
    };

    if (body !== undefined && body !== null) {
      finalHeaders['Content-Type'] = 'application/json';
    }

    if (resolvedToken) {
      finalHeaders.Authorization = `Bearer ${resolvedToken}`;
    }

    const response = await fetch(url, {
      method,
      headers: finalHeaders,
      body:
        body !== undefined && body !== null ? JSON.stringify(body) : undefined,
    });

    const contentType = response.headers.get('content-type') || '';
    const payload = contentType.includes('application/json')
      ? await response.json().catch(() => null)
      : await response.text().catch(() => null);

    if (!response.ok) {
      const apiError =
        payload && typeof payload === 'object' ? payload.error : null;
      throw new ApiClientError(
        apiError?.message || `Erro na requisição (${response.status}).`,
        {
          status: response.status,
          code: apiError?.code || 'HTTP_ERROR',
          details: apiError?.details ?? null,
        },
      );
    }

    return payload;
  }

  return {
    request,

    // Saúde da API
    getHealth() {
      return request('/health');
    },

    // Autenticação
    async registrar(dados) {
      return request('/auth/registrar', {
        method: 'POST',
        body: dados,
      });
    },

    async login(credenciais) {
      const data = await request('/auth/login', {
        method: 'POST',
        body: credenciais,
      });
      if (data?.token) {
        setAuthToken(data.token);
      }
      return data;
    },

    logout() {
      setAuthToken(null);
    },

    // Produtos
    listarProdutos(filtros = {}) {
      const params = new URLSearchParams();
      if (filtros.ativo !== undefined) {
        params.set('ativo', String(filtros.ativo));
      }
      const query = params.toString();
      return request(`/produtos${query ? `?${query}` : ''}`);
    },

    buscarProdutoPorId(id) {
      return request(`/produtos/${Number(id)}`);
    },

    criarProduto(produto, token) {
      return request('/produtos', {
        method: 'POST',
        body: produto,
        token,
      });
    },

    atualizarProduto(id, produto, token) {
      return request(`/produtos/${Number(id)}`, {
        method: 'PUT',
        body: produto,
        token,
      });
    },

    removerProduto(id, token) {
      return request(`/produtos/${Number(id)}`, {
        method: 'DELETE',
        token,
      });
    },

    // Pedidos
    criarPedido(pedido, token) {
      return request('/pedidos', {
        method: 'POST',
        body: pedido,
        token,
      });
    },

    buscarPedidoPorId(id, token) {
      return request(`/pedidos/${Number(id)}`, {
        method: 'GET',
        token,
      });
    },

    // Pagamentos
    buscarPagamentoPorPedido(pedidoId, token) {
      return request(`/pedidos/${Number(pedidoId)}/pagamento`, {
        method: 'GET',
        token,
      });
    },

    confirmarPagamento(pedidoId, payload = {}, token) {
      return request(`/pedidos/${Number(pedidoId)}/pagamento`, {
        method: 'POST',
        body: payload,
        token,
      });
    },
  };
}

export const apiClient = createApiClient();
