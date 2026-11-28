import { Request, Response, NextFunction } from 'express';
import {
  PedidoService,
  CanalPedidoType,
} from '../../application/services/PedidoService';
import { prisma } from '../../infrastructure/database/prisma';
import { AppError } from '../../domain/errors/AppError';

const pedidoService = new PedidoService();
const canaisValidos: readonly CanalPedidoType[] = [
  'APP',
  'TOTEM',
  'BALCAO',
  'PICKUP',
  'WEB',
];

export class PedidoController {
  async criar(req: Request, res: Response, next: NextFunction) {
    try {
      const { usuarioId, unidadeId, canal, metodoPagamento, itens } = req.body;

      const usuarioIdNum = Number(usuarioId);
      const unidadeIdNum = Number(unidadeId);

      if (!Number.isInteger(usuarioIdNum) || usuarioIdNum <= 0) {
        throw new AppError('VALIDATION_ERROR', 'usuarioId inválido.', 400);
      }

      if (!Number.isInteger(unidadeIdNum) || unidadeIdNum <= 0) {
        throw new AppError('VALIDATION_ERROR', 'unidadeId inválido.', 400);
      }

      if (!canal || !canaisValidos.includes(canal)) {
        throw new AppError(
          'VALIDATION_ERROR',
          `Canal inválido. Use um dos valores: ${canaisValidos.join(', ')}.`,
          400,
        );
      }

      if (!Array.isArray(itens) || itens.length === 0) {
        throw new AppError(
          'VALIDATION_ERROR',
          'O pedido deve conter ao menos um item.',
          400,
        );
      }

      const itensNormalizados = itens.map((item: any) => ({
        produtoId: Number(item?.produtoId),
        quantidade: Number(item?.quantidade),
      }));

      const pedido = await pedidoService.criarPedido({
        usuarioId: usuarioIdNum,
        unidadeId: unidadeIdNum,
        canal: canal as CanalPedidoType,
        metodoPagamento,
        itens: itensNormalizados,
      });

      return res.status(201).json(pedido);
    } catch (error) {
      return next(error);
    }
  }

  async buscarPorId(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);

      if (!Number.isInteger(id) || id <= 0) {
        throw new AppError('VALIDATION_ERROR', 'ID do pedido inválido.', 400);
      }

      const pedido = await prisma.pedido.findUnique({
        where: { id },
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

      if (!pedido) {
        throw new AppError('NOT_FOUND', `Pedido ${id} não encontrado.`, 404);
      }

      return res.status(200).json(pedido);
    } catch (error) {
      return next(error);
    }
  }
}
