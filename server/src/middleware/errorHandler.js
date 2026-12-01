export class AppError extends Error {
  constructor(message, statusCode = 400, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
  }
}

export function errorHandler(err, _req, res, _next) {
  const status = err.statusCode || 500;
  const payload = {
    error: err.message || 'Internal server error',
  };
  if (err.details) {
    payload.details = err.details;
  }
  if (process.env.NODE_ENV === 'development' && status >= 500) {
    payload.stack = err.stack;
  }
  res.status(status).json(payload);
}
