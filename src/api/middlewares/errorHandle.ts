import { Request, Response, NextFunction } from 'express';
import { AppError } from '../../domain/errors/AppError';

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: err.error,
      message: err.message,
      details: err.details,
      timestamp: new Date().toISOString(),
      path: req.originalUrl,
    });
    return;
  }

  console.error('Erro não tratado:', err);

  res.status(500).json({
    error: 'INTERNAL_SERVER_ERROR',
    message: 'Erro interno do servidor',
    details: null,
    timestamp: new Date().toISOString(),
    path: req.originalUrl,
  });
}
