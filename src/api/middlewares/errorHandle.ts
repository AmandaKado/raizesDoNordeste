import { Request, Response, NextFunction } from 'express';

export function errorHandler(
  err: any,
  _req: Request,
  res: Response,
  _next: NextFunction,
) {
  const statusCode = typeof err?.statusCode === 'number' ? err.statusCode : 500;
  const code =
    typeof err?.code === 'string' ? err.code : 'INTERNAL_SERVER_ERROR';
  const message =
    typeof err?.message === 'string'
      ? err.message
      : 'Erro interno do servidor.';

  return res.status(statusCode).json({
    error: {
      code,
      message,
      ...(err?.details !== undefined ? { details: err.details } : {}),
    },
  });
}
