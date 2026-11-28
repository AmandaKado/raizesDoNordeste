import { apiClient, ApiClientError } from '../api/apiClient.js';
import { authModule } from './authModule.js';

const CART_STORAGE_KEY = 'raizes_nordeste_carrinho';

function lerCarrinhoSalvo() {
  if (typeof window === 'undefined' || !window.localStorage) {
    return [];
  }

  const raw = window.localStorage.getItem(CART_STORAGE_KEY);
  if (!raw) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    window.localStorage.removeItem(CART_STORAGE_KEY);
    return [];
  }
}

function salvarCarrinho(itens) {
  if (typeof window === 'undefined' || !window.localStorage) {
    return;
  }
  window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(itens));
}

export const carrinhoModule = {
  listarItens() {
    return lerCarrinhoSalvo();
  },

  obterQuantidadeTotal() {
    return lerCarrinhoSalvo().reduce(
      (acumulador, item) => acumulador + Number(item.quantidade || 0),
      0,
    );
  },

  obterTotal() {
    const total = lerCarrinhoSalvo().reduce(
      (acumulador, item) =>
        acumulador + Number(item.preco || 0) * Number(item.quantidade || 0),
      0,
    );
    return Number(total.toFixed(2));
  },

  adicionarItem(produto, quantidade = 1) {
    const produtoId = Number(produto?.id);
    const qtd = Number(quantidade);

    if (!Number.isInteger(produtoId) || produtoId <= 0) {
      throw new Error('Produto inválido para adicionar ao carrinho.');
    }
    if (!Number.isInteger(qtd) || qtd <= 0) {
      throw new Error(
        'A quantidade deve ser um número inteiro maior que zero.',
      );
    }

    const itens = lerCarrinhoSalvo();
    const existente = itens.find((item) => item.produtoId === produtoId);

    if (existente) {
      existente.quantidade += qtd;
      existente.nome = produto.nome ?? existente.nome;
      existente.preco = Number(produto.preco ?? existente.preco);
    } else {
      itens.push({
        produtoId,
        nome: String(produto.nome || `Produto #${produtoId}`),
        preco: Number(produto.preco || 0),
        quantidade: qtd,
      });
    }

    salvarCarrinho(itens);
    return itens;
  },

  atualizarQuantidade(produtoId, novaQuantidade) {
    const idNum = Number(produtoId);
    const qtdNum = Number(novaQuantidade);

    if (!Number.isInteger(qtdNum) || qtdNum <= 0) {
      return this.removerItem(idNum);
    }

    const itens = lerCarrinhoSalvo().map((item) =>
      item.produtoId === idNum ? { ...item, quantidade: qtdNum } : item,
    );

    salvarCarrinho(itens);
    return itens;
  },

  removerItem(produtoId) {
    const idNum = Number(produtoId);
    const itens = lerCarrinhoSalvo().filter((item) => item.produtoId !== idNum);
    salvarCarrinho(itens);
    return itens;
  },

  limpar() {
    salvarCarrinho([]);
    return [];
  },

  montarPayloadPedido({
    usuarioId,
    unidadeId,
    canal = 'WEB',
    metodoPagamento = 'PIX_MOCK',
  } = {}) {
    const itens = lerCarrinhoSalvo();
    const usuarioAtual = authModule.getUsuario();
    const resolvedUsuarioId = Number(usuarioId ?? usuarioAtual?.id);
    const resolvedUnidadeId = Number(unidadeId);

    if (itens.length === 0) {
      throw new Error('O carrinho está vazio.');
    }
    if (!Number.isInteger(resolvedUsuarioId) || resolvedUsuarioId <= 0) {
      throw new Error('Usuário não identificado para finalizar o pedido.');
    }
    if (!Number.isInteger(resolvedUnidadeId) || resolvedUnidadeId <= 0) {
      throw new Error(
        'Selecione uma unidade válida antes de finalizar o pedido.',
      );
    }

    return {
      usuarioId: resolvedUsuarioId,
      unidadeId: resolvedUnidadeId,
      canal,
      metodoPagamento,
      itens: itens.map((item) => ({
        produtoId: Number(item.produtoId),
        quantidade: Number(item.quantidade),
      })),
    };
  },

  async finalizarPedido({
    usuarioId,
    unidadeId,
    canal = 'WEB',
    metodoPagamento = 'PIX_MOCK',
  } = {}) {
    const payload = this.montarPayloadPedido({
      usuarioId,
      unidadeId,
      canal,
      metodoPagamento,
    });

    try {
      const pedidoCriado = await apiClient.criarPedido(payload);
      this.limpar();
      return pedidoCriado;
    } catch (error) {
      if (error instanceof ApiClientError && error.status === 409) {
        // Mantém o carrinho intacto e repassa os detalhes de conflito de estoque (error.details)
        throw error;
      }
      throw error;
    }
  },
};
