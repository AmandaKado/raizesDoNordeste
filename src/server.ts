import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { router } from './api/routes';
import { errorHandler } from './api/middlewares/errorHandler';

const app = express();
const port = Number(process.env.PORT) || 3000;

app.use(cors());
app.use(express.json());

app.use(router);
app.use(errorHandler);

app.listen(port, () => {
  console.log(`Servidor rodando em http://localhost:${port}`);
});
