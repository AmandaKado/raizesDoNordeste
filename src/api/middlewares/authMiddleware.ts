import { Request, Response, NextFunction } from 'express';
import jwt, { JwtPayload } from 'jsonwebtoken';
import { AppError } from '../../domain/errors/AppError';

const JWT_SECRET = process.env.JWT_SECRET || 'raizes-do-nordeste-secret';

export interface UsuarioAutenticado {
  id: number;
  email: string;
  role?: string;
  perfil?: string;
}

declare global {
  namespace Express {
    interface Request {
      usuario?: UsuarioAutenticado;
    }
  }
}

export function authMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      throw new AppError(
        'UNAUTHORIZED',
        'Token de autenticação não fornecido.',
        401,
      );
    }

    const [scheme, token] = authHeader.trim().split(/\s+/);

    if (scheme !== 'Bearer' || !token) {
      throw new AppError(
        'UNAUTHORIZED',
        'Formato de autorização inválido. Use Bearer <token>.',
        401,
      );
    }

    const decoded = jwt.verify(token, JWT_SECRET) as JwtPayload;
    const id = Number(decoded.sub);

    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError('UNAUTHORIZED', 'Token inválido ou malformado.', 401);
    }

    const roleValue = decoded.role ?? decoded.perfil;

    req.usuario = {
      id,
      email: String(decoded.email ?? ''),
      ...(roleValue !== undefined
        ? {
            role: String(roleValue),
            perfil: String(roleValue),
          }
        : {}),
    };

    return next();
  } catch (error) {
    if (error instanceof AppError) {
      return next(error);
    }

    return next(
      new AppError('UNAUTHORIZED', 'Token inválido ou expirado.', 401),
    );
  }
}
