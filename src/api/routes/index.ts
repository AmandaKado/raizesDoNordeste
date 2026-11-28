import { Router } from 'express';
import { AuthController } from '../controllers/AuthController';
import { ProdutoController } from '../controllers/ProdutoController';
import { PedidoController } from '../controllers/PedidoController';
import { PagamentoController } from '../controllers/PagamentoController';
import { authMiddleware } from '../middlewares/authMiddleware';

const router = Router();

const authController = new AuthController();
const produtoController = new ProdutoController();
const pedidoController = new PedidoController();
const pagamentoController = new PagamentoController();

// Autenticação
router.post('/auth/registrar', (req, res, next) =>
  authController.registrar(req, res, next),
);
router.post('/auth/login', (req, res, next) =>
  authController.login(req, res, next),
);

// Produtos (leitura pública; escrita protegida por JWT)
router.get('/produtos', (req, res, next) =>
  produtoController.listar(req, res, next),
);
router.get('/produtos/:id', (req, res, next) =>
  produtoController.buscarPorId(req, res, next),
);
router.post('/produtos', authMiddleware, (req, res, next) =>
  produtoController.criar(req, res, next),
);
router.put('/produtos/:id', authMiddleware, (req, res, next) =>
  produtoController.atualizar(req, res, next),
);
router.delete('/produtos/:id', authMiddleware, (req, res, next) =>
  produtoController.remover(req, res, next),
);

// Pedidos
router.post('/pedidos', (req, res, next) =>
  pedidoController.criar(req, res, next),
);
router.get('/pedidos/:id', (req, res, next) =>
  pedidoController.buscarPorId(req, res, next),
);

// Pagamentos
router.get('/pedidos/:pedidoId/pagamento', (req, res, next) =>
  pagamentoController.buscarPorPedido(req, res, next),
);
router.post('/pedidos/:pedidoId/pagamento', (req, res, next) =>
  pagamentoController.confirmar(req, res, next),
);

export { router };
export default router;
