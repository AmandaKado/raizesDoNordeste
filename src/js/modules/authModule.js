import { apiClient, getAuthToken, setAuthToken } from '../api/apiClient.js';

const USER_STORAGE_KEY = 'raizes_nordeste_usuario';

function lerUsuarioSalvo() {
  if (typeof window === 'undefined' || !window.localStorage) {
    return null;
  }
  const raw = window.localStorage.getItem(USER_STORAGE_KEY);
  if (!raw) {
    return null;
  }
  try {
    return JSON.parse(raw);
  } catch {
    window.localStorage.removeItem(USER_STORAGE_KEY);
    return null;
  }
}

function salvarUsuario(usuario) {
  if (typeof window === 'undefined' || !window.localStorage) {
    return;
  }
  if (usuario) {
    window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(usuario));
  } else {
    window.localStorage.removeItem(USER_STORAGE_KEY);
  }
}

export const authModule = {
  getToken() {
    return getAuthToken();
  },

  getUsuario() {
    return lerUsuarioSalvo();
  },

  estaAutenticado() {
    return Boolean(getAuthToken());
  },

  async registrar({ nome, email, senha, perfil }) {
    return apiClient.registrar({
      nome: String(nome || '').trim(),
      email: String(email || '')
        .trim()
        .toLowerCase(),
      senha: String(senha || ''),
      ...(perfil ? { perfil } : {}),
    });
  },

  async login({ email, senha }) {
    const resposta = await apiClient.login({
      email: String(email || '')
        .trim()
        .toLowerCase(),
      senha: String(senha || ''),
    });

    if (resposta?.token) {
      setAuthToken(resposta.token);
    }

    if (resposta?.usuario) {
      salvarUsuario(resposta.usuario);
    }

    return resposta;
  },

  logout() {
    apiClient.logout();
    salvarUsuario(null);
  },
};
