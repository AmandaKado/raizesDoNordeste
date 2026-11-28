import { Prisma } from '@prisma/client';
import { prisma } from '../../infrastructure/database/prisma';
import { AppError } from '../../domain/errors/AppError';

export type CanalPedidoType = 'APP' | 'TOTEM' | 'BALCAO' | 'PICKUP' | 'WEB';

export interface CriarPedidoItemInput {
  produtoId: number;
  quantidade: number;
}

export interface CriarPedidoInput {
  usuarioId: number;
  unidadeId: number;
  canal: CanalPedidoType;
  metodoPagamento?: string;
  itens: CriarPedidoItemInput[];
}

export class PedidoService {
  async criarPedido(input: CriarPedidoInput) {
    const {
      usuarioId,
      unidadeId,
      canal,
      metodoPagamento = 'PIX_MOCK',
      itens,
    } = input;

    if (!itens || itens.length === 0) {
      throw new AppError(
        'VALIDATION_ERROR',
        'O pedido deve conter ao menos um item.',
        400,
      );
    }

    for (const item of itens) {
      if (!Number.isInteger(item.quantidade) || item.quantidade <= 0) {
        throw new AppError(
          'VALIDATION_ERROR',
          `Quantidade inválida para o produto ${item.produtoId}.`,
          400,
        );
      }
    }

    return prisma.$transaction(async (tx) => {
      const usuario = await tx.usuario.findUnique({ where: { id: usuarioId } });
      if (!usuario) {
        throw new AppError(
          'NOT_FOUND',
          `Usuário ${usuarioId} não encontrado.`,
          404,
        );
      }

      const unidade = await tx.unidade.findUnique({ where: { id: unidadeId } });
      if (!unidade || !unidade.ativa) {
        throw new AppError(
          'NOT_FOUND',
          `Unidade ${unidadeId} não encontrada ou inativa.`,
          404,
        );
      }

      const produtoIds = itens.map((i) => i.produtoId);
      const produtos = await tx.produto.findMany({
        where: { id: { in: produtoIds }, ativo: true },
      });

      const produtoMap = new Map(produtos.map((p) => [p.id, p]));
      for (const item of itens) {
        if (!produtoMap.has(item.produtoId)) {
          throw new AppError(
            'NOT_FOUND',
            `Produto ${item.produtoId} não encontrado ou inativo.`,
            404,
          );
        }
      }

      const estoques = await tx.estoque.findMany({
        where: {
          unidadeId,
          produtoId: { in: produtoIds },
        },
      });
      const estoqueMap = new Map(estoques.map((e) => [e.produtoId, e]));

      const conflitos: Array<{
        produtoId: number;
        produtoNome: string;
        solicitado: number;
        disponivel: number;
      }> = [];

      for (const item of itens) {
        const produto = produtoMap.get(item.produtoId)!;
        const registroEstoque = estoqueMap.get(item.produtoId);
        const disponivel = registroEstoque ? registroEstoque.quantidade : 0;

        if (disponivel < item.quantidade) {
          conflitos.push({
            produtoId: item.produtoId,
            produtoNome: produto.nome,
            solicitado: item.quantidade,
            disponivel,
          });
        }
      }

      if (conflitos.length > 0) {
        throw new AppError(
          'INSUFFICIENT_STOCK',
          'Estoque insuficiente na unidade selecionada para um ou mais itens.',
          409,
          conflitos,
        );
      }

      let totalDecimal = new Prisma.Decimal(0);
      const itensParaCriar: Array<{
        produtoId: number;
        quantidade: number;
        precoUnit: Prisma.Decimal;
      }> = [];

      for (const item of itens) {
        const produto = produtoMap.get(item.produtoId)!;
        const precoUnit = produto.preco;
        const subtotal = precoUnit.mul(item.quantidade);
        totalDecimal = totalDecimal.add(subtotal);

        await tx.estoque.update({
          where: {
            unidadeId_produtoId: {
              unidadeId,
              produtoId: item.produtoId,
            },
          },
          data: {
            quantidade: {
              decrement: item.quantidade,
            },
          },
        });

        itensParaCriar.push({
          produtoId: item.produtoId,
          quantidade: item.quantidade,
          precoUnit,
        });
      }

      const pedidoCriado = await tx.pedido.create({
        data: {
          usuarioId,
          unidadeId,
          canal: canal as never,
          status: 'CONFIRMADO',
          total: totalDecimal,
          itempedido: {
            create: itensParaCriar,
          },
          pagamento: {
            create: {
              metodo: metodoPagamento,
              status: 'APROVADO',
              valor: totalDecimal,
            },
          },
        },
        include: {
          unidade: true,
          itempedido: {
            include: {
              produto: true,
            },
          },
          pagamento: true,
        },
      });

      return pedidoCriado;
    });
  }
}
