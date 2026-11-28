export class AppError extends Error {
  public readonly statusCode: number;
  public readonly error: string;
  public readonly details: unknown;

  constructor(
    message: string,
    statusCode = 400,
    error = 'APP_ERROR',
    details: unknown = null,
  ) {
    super(message);
    this.statusCode = statusCode;
    this.error = error;
    this.details = details;
    Object.setPrototypeOf(this, AppError.prototype);
  }
}
