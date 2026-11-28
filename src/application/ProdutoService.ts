import { Prisma } from '@prisma/client';
import { prisma } from '../../infrastructure/database/prisma';
import { AppError } from '../../domain/errors/AppError';

export interface CriarProdutoInput {
  nome: string;
  descricao?: string | null;
  preco: number;
  ativo?: boolean;
}

export interface AtualizarProdutoInput {
  nome?: string;
  descricao?: string | null;
  preco?: number;
  ativo?: boolean;
}

export class ProdutoService {
  private validarId(id: number): number {
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError('VALIDATION_ERROR', 'ID do produto inválido.', 400);
    }
    return id;
  }

  private validarPreco(preco: number): Prisma.Decimal {
    const precoNum = Number(preco);
    if (Number.isNaN(precoNum) || precoNum <= 0) {
      throw new AppError(
        'VALIDATION_ERROR',
        'O preço do produto deve ser um número maior que zero.',
        400,
      );
    }
    return new Prisma.Decimal(precoNum.toFixed(2));
  }

  async listar(ativo?: string) {
    const where: Prisma.produtoWhereInput = {};

    if (ativo === 'true') {
      where.ativo = true;
    } else if (ativo === 'false') {
      where.ativo = false;
    }

    return prisma.produto.findMany({
      where,
      orderBy: { id: 'asc' },
    });
  }

  async buscarPorId(id: number) {
    const produtoId = this.validarId(id);

    const produto = await prisma.produto.findUnique({
      where: { id: produtoId },
      include: {
        estoque: true,
      },
    });

    if (!produto) {
      throw new AppError(
        'NOT_FOUND',
        `Produto ${produtoId} não encontrado.`,
        404,
      );
    }

    return produto;
  }

  async criar(input: CriarProdutoInput) {
    const nomeLimpo = String(input.nome ?? '').trim();
    if (!nomeLimpo) {
      throw new AppError(
        'VALIDATION_ERROR',
        'O nome do produto é obrigatório.',
        400,
      );
    }

    const precoDecimal = this.validarPreco(input.preco);

    return prisma.produto.create({
      data: {
        nome: nomeLimpo,
        descricao:
          input.descricao !== undefined && input.descricao !== null
            ? String(input.descricao).trim()
            : null,
        preco: precoDecimal,
        ativo: input.ativo !== undefined ? Boolean(input.ativo) : true,
      },
    });
  }

  async atualizar(id: number, input: AtualizarProdutoInput) {
    const produtoId = this.validarId(id);

    const existente = await prisma.produto.findUnique({
      where: { id: produtoId },
    });

    if (!existente) {
      throw new AppError(
        'NOT_FOUND',
        `Produto ${produtoId} não encontrado.`,
        404,
      );
    }

    const data: Prisma.produtoUpdateInput = {};

    if (input.nome !== undefined) {
      const nomeLimpo = String(input.nome).trim();
      if (!nomeLimpo) {
        throw new AppError(
          'VALIDATION_ERROR',
          'O nome do produto não pode ser vazio.',
          400,
        );
      }
      data.nome = nomeLimpo;
    }

    if (input.descricao !== undefined) {
      data.descricao =
        input.descricao !== null ? String(input.descricao).trim() : null;
    }

    if (input.preco !== undefined) {
      data.preco = this.validarPreco(input.preco);
    }

    if (input.ativo !== undefined) {
      data.ativo = Boolean(input.ativo);
    }

    return prisma.produto.update({
      where: { id: produtoId },
      data,
    });
  }

  async remover(id: number) {
    const produtoId = this.validarId(id);

    const existente = await prisma.produto.findUnique({
      where: { id: produtoId },
    });

    if (!existente) {
      throw new AppError(
        'NOT_FOUND',
        `Produto ${produtoId} não encontrado.`,
        404,
      );
    }

    await prisma.produto.delete({
      where: { id: produtoId },
    });
  }
}
