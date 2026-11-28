import { Router } from 'express';
import { PedidoController } from '../controllers/PedidoController';

const router = Router();
const pedidoController = new PedidoController();

router.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'raizes-do-nordeste-api',
    timestamp: new Date().toISOString(),
  });
});

router.post('/pedidos', (req, res, next) =>
  pedidoController.criar(req, res, next),
);

export { router };
