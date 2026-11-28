import { prisma } from '../../infrastructure/database/prisma';
import { AppError } from '../../domain/errors/AppError';

export const METODOS_PAGAMENTO_VALIDOS = [
  'PIX_MOCK',
  'CARTAO_MOCK',
  'DINHEIRO_BALCAO',
] as const;

export type MetodoPagamentoType = (typeof METODOS_PAGAMENTO_VALIDOS)[number];

export interface ConfirmarPagamentoInput {
  pedidoId: number;
  metodo?: string;
}

export class PagamentoService {
  async buscarPorPedido(pedidoId: number) {
    if (!Number.isInteger(pedidoId) || pedidoId <= 0) {
      throw new AppError('VALIDATION_ERROR', 'pedidoId inválido.', 400);
    }

    const pedido = await prisma.pedido.findUnique({
      where: { id: pedidoId },
      include: {
        pagamento: true,
      },
    });

    if (!pedido) {
      throw new AppError(
        'NOT_FOUND',
        `Pedido ${pedidoId} não encontrado.`,
        404,
      );
    }

    return {
      pedidoId: pedido.id,
      statusPedido: pedido.status,
      total: pedido.total,
      pagamento: pedido.pagamento,
    };
  }

  async confirmar(input: ConfirmarPagamentoInput) {
    const { pedidoId, metodo } = input;

    if (!Number.isInteger(pedidoId) || pedidoId <= 0) {
      throw new AppError('VALIDATION_ERROR', 'pedidoId inválido.', 400);
    }

    if (
      metodo !== undefined &&
      !METODOS_PAGAMENTO_VALIDOS.includes(metodo as MetodoPagamentoType)
    ) {
      throw new AppError(
        'VALIDATION_ERROR',
        `Método de pagamento inválido. Use: ${METODOS_PAGAMENTO_VALIDOS.join(', ')}.`,
        400,
      );
    }

    return prisma.$transaction(async (tx) => {
      const pedido = await tx.pedido.findUnique({
        where: { id: pedidoId },
        include: {
          pagamento: true,
        },
      });

      if (!pedido) {
        throw new AppError(
          'NOT_FOUND',
          `Pedido ${pedidoId} não encontrado.`,
          404,
        );
      }

      const metodoEscolhido = metodo ?? pedido.pagamento?.metodo ?? 'PIX_MOCK';

      const pagamentoAtualizado = pedido.pagamento
        ? await tx.pagamento.update({
            where: { id: pedido.pagamento.id },
            data: {
              metodo: metodoEscolhido,
              status: 'APROVADO',
              valor: pedido.total,
            },
          })
        : await tx.pagamento.create({
            data: {
              pedidoId: pedido.id,
              metodo: metodoEscolhido,
              status: 'APROVADO',
              valor: pedido.total,
            },
          });

      return {
        pedidoId: pedido.id,
        statusPedido: pedido.status,
        pagamento: pagamentoAtualizado,
      };
    });
  }
}
