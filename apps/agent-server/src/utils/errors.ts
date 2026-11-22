export class AppError extends Error {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  public readonly code: string;
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  public readonly details?: unknown;

  constructor(code: string, message: string, details?: unknown) {
    super(message);
    this.code = code;
    this.details = details;
    this.name = 'AppError';
    Error.captureStackTrace(this, this.constructor);
  }
}

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}