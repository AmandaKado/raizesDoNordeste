import { Request, Response, NextFunction } from 'express';
import { Prisma } from '@prisma/client';
import { prisma } from '../../infrastructure/database/prisma';
import { AppError } from '../../domain/errors/AppError';

export class ProdutoController {
  async listar(req: Request, res: Response, next: NextFunction) {
    try {
      const { ativo } = req.query;

      const where: Prisma.produtoWhereInput = {};
      if (ativo === 'true') {
        where.ativo = true;
      } else if (ativo === 'false') {
        where.ativo = false;
      }

      const produtos = await prisma.produto.findMany({
        where,
        orderBy: { id: 'asc' },
      });

      return res.status(200).json(produtos);
    } catch (error) {
      return next(error);
    }
  }

  async buscarPorId(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);

      if (!Number.isInteger(id) || id <= 0) {
        throw new AppError('VALIDATION_ERROR', 'ID do produto inválido.', 400);
      }

      const produto = await prisma.produto.findUnique({
        where: { id },
        include: {
          estoque: true,
        },
      });

      if (!produto) {
        throw new AppError('NOT_FOUND', `Produto ${id} não encontrado.`, 404);
      }

      return res.status(200).json(produto);
    } catch (error) {
      return next(error);
    }
  }

  async criar(req: Request, res: Response, next: NextFunction) {
    try {
      const { nome, descricao, preco, ativo = true } = req.body;

      if (!nome || String(nome).trim().length === 0) {
        throw new AppError(
          'VALIDATION_ERROR',
          'O nome do produto é obrigatório.',
          400,
        );
      }

      const precoNum = Number(preco);
      if (Number.isNaN(precoNum) || precoNum <= 0) {
        throw new AppError(
          'VALIDATION_ERROR',
          'O preço do produto deve ser um número maior que zero.',
          400,
        );
      }

      const produto = await prisma.produto.create({
        data: {
          nome: String(nome).trim(),
          descricao: descricao ? String(descricao).trim() : null,
          preco: new Prisma.Decimal(precoNum.toFixed(2)),
          ativo: Boolean(ativo),
        },
      });

      return res.status(201).json(produto);
    } catch (error) {
      return next(error);
    }
  }

  async atualizar(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);

      if (!Number.isInteger(id) || id <= 0) {
        throw new AppError('VALIDATION_ERROR', 'ID do produto inválido.', 400);
      }

      const existente = await prisma.produto.findUnique({ where: { id } });
      if (!existente) {
        throw new AppError('NOT_FOUND', `Produto ${id} não encontrado.`, 404);
      }

      const { nome, descricao, preco, ativo } = req.body;
      const data: Prisma.produtoUpdateInput = {};

      if (nome !== undefined) {
        if (String(nome).trim().length === 0) {
          throw new AppError(
            'VALIDATION_ERROR',
            'O nome do produto não pode ser vazio.',
            400,
          );
        }
        data.nome = String(nome).trim();
      }

      if (descricao !== undefined) {
        data.descricao = descricao ? String(descricao).trim() : null;
      }

      if (preco !== undefined) {
        const precoNum = Number(preco);
        if (Number.isNaN(precoNum) || precoNum <= 0) {
          throw new AppError(
            'VALIDATION_ERROR',
            'O preço do produto deve ser um número maior que zero.',
            400,
          );
        }
        data.preco = new Prisma.Decimal(precoNum.toFixed(2));
      }

      if (ativo !== undefined) {
        data.ativo = Boolean(ativo);
      }

      const atualizado = await prisma.produto.update({
        where: { id },
        data,
      });

      return res.status(200).json(atualizado);
    } catch (error) {
      return next(error);
    }
  }

  async remover(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);

      if (!Number.isInteger(id) || id <= 0) {
        throw new AppError('VALIDATION_ERROR', 'ID do produto inválido.', 400);
      }

      const existente = await prisma.produto.findUnique({ where: { id } });
      if (!existente) {
        throw new AppError('NOT_FOUND', `Produto ${id} não encontrado.`, 404);
      }

      await prisma.produto.delete({ where: { id } });

      return res.status(204).send();
    } catch (error) {
      return next(error);
    }
  }
}
