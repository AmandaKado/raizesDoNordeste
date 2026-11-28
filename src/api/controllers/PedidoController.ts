import { Request, Response, NextFunction } from 'express';
import {
  PedidoService,
  CanalPedidoType,
} from '../../application/services/PedidoService';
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

      if (!canal || !canaisValidos.includes(canal)) {
        throw new AppError(
          400,
          'VALIDATION_ERROR',
          `Canal inválido. Use um dos valores: ${canaisValidos.join(', ')}.`,
        );
      }

      const itensNormalizados = Array.isArray(itens)
        ? itens.map((item: any) => ({
            produtoId: String(item.produtoId),
            quantidade: Number(item.quantidade),
          }))
        : [];

      const pedido = await pedidoService.criarPedido({
        usuarioId: String(usuarioId),
        unidadeId: String(unidadeId),
        canal: canal as CanalPedidoType,
        metodoPagamento,
        itens: itensNormalizados,
      });

      return res.status(201).json(pedido);
    } catch (error) {
      return next(error);
    }
  }
}
