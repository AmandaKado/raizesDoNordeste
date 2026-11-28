import { Request, Response, NextFunction } from 'express';
import { ProdutoService } from '../../application/ProdutoService';
import { AppError } from '../../domain/errors/AppError';

const produtoService = new ProdutoService();

export class ProdutoController {
  async listar(req: Request, res: Response, next: NextFunction) {
    try {
      const ativo =
        typeof req.query.ativo === 'string' ? req.query.ativo : undefined;
      const produtos = await produtoService.listar(ativo);
      return res.status(200).json(produtos);
    } catch (error) {
      return next(error);
    }
  }

  async buscarPorId(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const produto = await produtoService.buscarPorId(id);
      return res.status(200).json(produto);
    } catch (error) {
      return next(error);
    }
  }

  async criar(req: Request, res: Response, next: NextFunction) {
    try {
      const { nome, preco, ativo } = req.body ?? {};
      const produto = await produtoService.criar({ nome, preco, ativo });
      return res.status(201).json(produto);
    } catch (error) {
      return next(error);
    }
  }

  async atualizar(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const { nome, preco, ativo } = req.body ?? {};
      const atualizado = await produtoService.atualizar(id, {
        nome,
        preco,
        ativo,
      });
      return res.status(200).json(atualizado);
    } catch (error) {
      return next(error);
    }
  }

  async remover(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      await produtoService.remover(id);
      return res.status(204).send();
    } catch (error) {
      return next(error);
    }
  }
}
