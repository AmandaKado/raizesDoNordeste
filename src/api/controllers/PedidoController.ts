import { Request, Response, NextFunction } from 'express';
import { CanalPedido } from '@prisma/client';
import { PedidoService } from '../../application/services/PedidoService';
import { AppError } from '../../domain/errors/AppError';

const pedidoService = new PedidoService();
const canaisValidos = Object.values(CanalPedido);

export class PedidoController {
  async criar(req: Request, res: Response, next: NextFunction) {
    try {
      const { usuarioId, unidadeId, canal, metodoPagamento, itens } = req.body;

      if (!canal || !canaisValidos.includes(canal)) {
        throw new AppError(
          400,
          'VALIDATION_ERROR',
          `Canal inválido. Use um dos valores: ${canaisValidos.join(', ')}.`,
        );
      }

      const pedido = await pedidoService.criarPedido({
        usuarioId: Number(usuarioId),
        unidadeId: Number(unidadeId),
        canal,
        metodoPagamento,
        itens,
      });

      return res.status(201).json(pedido);
    } catch (error) {
      return next(error);
    }
  }
}
