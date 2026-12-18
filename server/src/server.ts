import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';
import { notesRouter } from './routes/notes.routes.js';
import { tasksRouter } from './routes/tasks.routes.js';
import { categoriesRouter } from './routes/categories.routes.js';
import { dashboardRouter } from './routes/dashboard.routes.js';
import { errorHandler, notFound } from './middleware/errors.js';

const app = express();
const helmetMiddleware = (helmet as unknown as () => express.RequestHandler)();
app.use(helmetMiddleware);
const allowedOrigins = new Set(
  (process.env.CLIENT_ORIGIN ?? 'http://localhost:3000,http://localhost:3001')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
);
const isAllowedOrigin = (origin: string) => allowedOrigins.has(origin)
  || /^https:\/\/[a-z0-9.-]+\.vercel\.app$/i.test(origin);
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || isAllowedOrigin(origin)) {
      callback(null, true);
      return;
    }
    callback(new Error('Origin not allowed by CORS'));
  },
}));
app.use(express.json({ limit: '1mb' }));
const healthResponse = (_req: express.Request, res: express.Response) => res.json({
  status: 'ok',
  service: 'organiser-api',
  endpoints: ['/api/health', '/api/notes', '/api/tasks', '/api/categories', '/api/dashboard'],
});
app.get('/', healthResponse);
app.get('/health', healthResponse);
app.get('/api', healthResponse);
app.get('/api/health', healthResponse);
app.use('/api/notes', notesRouter);
app.use('/api/tasks', tasksRouter);
app.use('/api/categories', categoriesRouter);
app.use('/api/dashboard', dashboardRouter);
app.use(notFound);
app.use((error: unknown, req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (error instanceof ZodError) { res.status(400).json({ error: 'Validation failed.', details: error.flatten() }); return; }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') { res.status(409).json({ error: 'That value already exists.' }); return; }
    if (error.code === 'P2025') { res.status(404).json({ error: 'The requested record was not found.' }); return; }
  }
  errorHandler(error, req, res, next);
});

export default app;

const currentFile = fileURLToPath(import.meta.url);
const entryFile = process.argv[1] ? path.resolve(process.argv[1]) : '';
if (entryFile === path.resolve(currentFile)) {
  const port = Number(process.env.PORT) || 4000;
  app.listen(port, () => console.log(`ORGANISER API listening on http://localhost:${port}`));
}
