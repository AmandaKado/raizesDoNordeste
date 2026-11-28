import 'dotenv/config';
import express, { Request, Response } from 'express';
import cors from 'cors';
import swaggerUi from 'swagger-ui-express';
import swaggerDocument from './api/docs/swagger.json';
import { router } from './api/routes';
import { errorHandle } from './api/middlewares/errorHandle';

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.use(cors());
app.use(express.json());

// Rota de saúde da API
app.get('/health', (_req: Request, res: Response) => {
  return res.status(200).json({
    status: 'ok',
    service: 'raizes-do-nordeste-api',
  });
});

// Documentação Swagger / OpenAPI
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

// Rotas da aplicação
app.use(router);

// Middleware global de tratamento de erros (sempre por último)
app.use(errorHandle);

app.listen(PORT, () => {
  console.log(
    `Servidor Raízes do Nordeste rodando em http://localhost:${PORT}`,
  );
  console.log(`Swagger disponível em http://localhost:${PORT}/api-docs`);
});
