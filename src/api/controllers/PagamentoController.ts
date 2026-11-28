import { Request, Response, NextFunction } from 'express';
import { prisma } from '../../infrastructure/database/prisma';
import { AppError } from '../../domain/errors/AppError';

const metodosValidos = ['PIX_MOCK', 'CARTAO_MOCK', 'DINHEIRO_BALCAO'] as const;

export class PagamentoController {
  async buscarPorPedido(req: Request, res: Response, next: NextFunction) {
    try {
      const pedidoId = Number(req.params.pedidoId);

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

      return res.status(200).json({
        pedidoId: pedido.id,
        statusPedido: pedido.status,
        total: pedido.total,
        pagamento: pedido.pagamento,
      });
    } catch (error) {
      return next(error);
    }
  }

  async confirmar(req: Request, res: Response, next: NextFunction) {
    try {
      const pedidoId = Number(req.params.pedidoId);
      const { metodo } = req.body;

      if (!Number.isInteger(pedidoId) || pedidoId <= 0) {
        throw new AppError('VALIDATION_ERROR', 'pedidoId inválido.', 400);
      }

      if (metodo && !metodosValidos.includes(metodo)) {
        throw new AppError(
          'VALIDATION_ERROR',
          `Método de pagamento inválido. Use: ${metodosValidos.join(', ')}.`,
          400,
        );
      }

      const resultado = await prisma.$transaction(async (tx) => {
        const pedido = await tx.pedido.findUnique({
          where: { id: pedidoId },
          include: { pagamento: true },
        });

        if (!pedido) {
          throw new AppError(
            'NOT_FOUND',
            `Pedido ${pedidoId} não encontrado.`,
            404,
          );
        }

        const metodoEscolhido =
          metodo || pedido.pagamento?.metodo || 'PIX_MOCK';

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

      return res.status(200).json(resultado);
    } catch (error) {
      return next(error);
    }
  }
}
