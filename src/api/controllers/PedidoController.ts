import { Request, Response, NextFunction } from 'express';
import { PedidoService } from '../../application/services/PedidoService';
import { AppError } from '../../domain/errors/AppError';

const pedidoService = new PedidoService();
const canaisValidos = ['APP', 'TOTEM', 'BALCAO', 'PICKUP', 'WEB'] as const;
type CanalValido = (typeof canaisValidos)[number];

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
        canal: canal as CanalValido,
        metodoPagamento,
        itens,
      });

      return res.status(201).json(pedido);
    } catch (error) {
      return next(error);
    }
  }
}
