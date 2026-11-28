import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';

const app = express();
const port = Number(process.env.PORT) || 3000;

app.use(cors());
app.use(express.json());

app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({ status: 'ok' });
});

app.use((err: any, req: Request, res: Response, _next: NextFunction) => {
  const statusCode = Number(err?.statusCode) || 500;
  res.status(statusCode).json({
    error:
      err?.error ||
      (statusCode === 500 ? 'INTERNAL_SERVER_ERROR' : 'APP_ERROR'),
    message: err?.message || 'Erro interno do servidor',
    details: err?.details || null,
    timestamp: new Date().toISOString(),
    path: req.originalUrl,
  });
});

app.listen(port, () => {
  console.log(`Servidor rodando em http://localhost:${port}`);
});
