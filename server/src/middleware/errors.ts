import type { ErrorRequestHandler, RequestHandler } from 'express';

export const notFound: RequestHandler = (req, res) => {
  res.status(404).json({
    error: 'Endpoint not found.',
    path: req.originalUrl,
    availableRoutes: ['/api/health', '/api/notes', '/api/tasks', '/api/categories', '/api/dashboard'],
  });
};

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  console.error(error);
  if (error?.name === 'MulterError') {
    res.status(400).json({ error: error.message });
    return;
  }
  const status = Number(error?.statusCode ?? error?.status) || 500;
  const message = status < 500 ? String(error.message) : 'Something went wrong. Please try again.';
  res.status(status).json({ error: message });
};
