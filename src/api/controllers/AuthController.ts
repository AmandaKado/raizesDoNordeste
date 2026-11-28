import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { prisma } from '../../infrastructure/database/prisma';
import { AppError } from '../../domain/errors/AppError';

const JWT_SECRET = process.env.JWT_SECRET || 'raizes-do-nordeste-secret';
const JWT_EXPIRES_IN = '8h';

export class AuthController {
  async registrar(req: Request, res: Response, next: NextFunction) {
    try {
      const { nome, email, senha, perfil, role } = req.body;
      const roleRecebida = role ?? perfil;

      if (!nome || !email || !senha) {
        throw new AppError(
          'VALIDATION_ERROR',
          'Nome, e-mail e senha são obrigatórios.',
          400,
        );
      }

      const emailNormalizado = String(email).trim().toLowerCase();

      const usuarioExistente = await prisma.usuario.findUnique({
        where: { email: emailNormalizado },
      });

      if (usuarioExistente) {
        throw new AppError(
          'CONFLICT_ERROR',
          'Já existe um usuário cadastrado com este e-mail.',
          409,
        );
      }

      const senhaHash = await bcrypt.hash(String(senha), 10);

      const usuario = await prisma.usuario.create({
        data: {
          nome: String(nome).trim(),
          email: emailNormalizado,
          senhaHash,
          ...(roleRecebida ? { role: String(roleRecebida) } : {}),
        },
        select: {
          id: true,
          nome: true,
          criadoEm: true,
          email: true,
          senhaHash: false,
          role: true,
        },
      });

      return res.status(201).json(usuario);
    } catch (error) {
      return next(error);
    }
  }

  async login(req: Request, res: Response, next: NextFunction) {
    try {
      const { email, senha } = req.body;

      if (!email || !senha) {
        throw new AppError(
          'VALIDATION_ERROR',
          'E-mail e senha são obrigatórios.',
          400,
        );
      }

      const emailNormalizado = String(email).trim().toLowerCase();

      const usuario = await prisma.usuario.findUnique({
        where: { email: emailNormalizado },
      });

      if (!usuario || !usuario.senhaHash) {
        throw new AppError('UNAUTHORIZED', 'E-mail ou senha inválidos.', 401);
      }

      const senhaValida = await bcrypt.compare(
        String(senha),
        usuario.senhaHash,
      );

      if (!senhaValida) {
        throw new AppError('UNAUTHORIZED', 'E-mail ou senha inválidos.', 401);
      }

      const token = jwt.sign(
        {
          sub: usuario.id,
          email: usuario.email,
          role: usuario.role,
        },
        JWT_SECRET,
        { expiresIn: JWT_EXPIRES_IN },
      );

      return res.status(200).json({
        token,
        usuario: {
          id: usuario.id,
          nome: usuario.nome,
          email: usuario.email,
          role: usuario.role,
        },
      });
    } catch (error) {
      return next(error);
    }
  }
}
