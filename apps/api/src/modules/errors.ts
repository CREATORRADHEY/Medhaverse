export class AppError extends Error {
  statusCode: number;
  code: string;
  details?: unknown;

  constructor(statusCode: number, code: string, message: string, details?: unknown) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export function bad(statusCode: number, message: string, code?: string, details?: unknown): AppError {
  const defaultCode =
    statusCode === 400
      ? 'BAD_INPUT'
      : statusCode === 401
        ? 'UNAUTHENTICATED'
        : statusCode === 403
          ? 'FORBIDDEN'
          : statusCode === 404
            ? 'NOT_FOUND'
            : statusCode === 409
              ? 'CONFLICT'
              : statusCode === 422
                ? 'GATE_BLOCKED'
                : statusCode === 501
                  ? 'NOT_CONFIGURED'
                  : 'REQUEST_ERROR';
  return new AppError(statusCode, code || defaultCode, message, details);
}
