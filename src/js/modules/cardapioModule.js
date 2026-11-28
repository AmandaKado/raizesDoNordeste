import { apiClient } from '../api/apiClient.js';

let cacheProdutos = [];

export function formatarPrecoBRL(valor) {
  const numero = Number(valor ?? 0);
  return numero.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

export const cardapioModule = {
  getCache() {
    return [...cacheProdutos];
  },

  async carregarCardapio({ apenasAtivos = true, termoBusca = '' } = {}) {
    const filtros = apenasAtivos ? { ativo: true } : {};
    const produtos = await apiClient.listarProdutos(filtros);

    cacheProdutos = Array.isArray(produtos) ? produtos : [];

    return this.filtrarLocal(termoBusca);
  },

  filtrarLocal(termoBusca = '') {
    const termo = String(termoBusca || '')
      .trim()
      .toLowerCase();
    if (!termo) {
      return [...cacheProdutos];
    }

    return cacheProdutos.filter((produto) => {
      const nome = String(produto.nome || '').toLowerCase();
      const descricao = String(produto.descricao || '').toLowerCase();
      return nome.includes(termo) || descricao.includes(termo);
    });
  },

  async buscarProduto(id) {
    return apiClient.buscarProdutoPorId(id);
  },

  async criarProduto({ nome, descricao = null, preco, ativo = true }) {
    const novoProduto = await apiClient.criarProduto({
      nome: String(nome || '').trim(),
      descricao: descricao ? String(descricao).trim() : null,
      preco: Number(preco),
      ativo: Boolean(ativo),
    });

    cacheProdutos.push(novoProduto);
    return novoProduto;
  },

  async atualizarProduto(id, dados) {
    const atualizado = await apiClient.atualizarProduto(id, dados);
    cacheProdutos = cacheProdutos.map((item) =>
      item.id === atualizado.id ? atualizado : item,
    );
    return atualizado;
  },

  async removerProduto(id) {
    await apiClient.removerProduto(id);
    const idNum = Number(id);
    cacheProdutos = cacheProdutos.filter((item) => item.id !== idNum);
  },
};
