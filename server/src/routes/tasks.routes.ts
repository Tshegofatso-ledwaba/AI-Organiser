import { Router } from 'express';
import { prisma, withDatabaseRetry } from '../config/db.js';
import { taskInputSchema } from '../validations/schemas.js';

export const tasksRouter = Router();
const taskInclude = { category: true, sources: { include: { note: { select: { id: true, title: true } } } } } as const;

tasksRouter.get('/', async (req, res) => {
  const status = typeof req.query.status === 'string' ? req.query.status : undefined;
  const priority = typeof req.query.priority === 'string' ? req.query.priority : undefined;
  const categoryId = typeof req.query.categoryId === 'string' ? req.query.categoryId : undefined;
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const tasks = await withDatabaseRetry(() => prisma.task.findMany({
    where: {
      ...(status ? { status: status as 'TODO' | 'IN_PROGRESS' | 'COMPLETED' } : {}),
      ...(priority ? { priority: priority as 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT' } : {}),
      ...(categoryId ? { categoryId } : {}),
      ...(q ? { OR: [{ title: { contains: q, mode: 'insensitive' } }, { description: { contains: q, mode: 'insensitive' } }] } : {}),
    }, include: taskInclude, orderBy: [{ status: 'asc' }, { dueDate: 'asc' }, { createdAt: 'desc' }],
  }));
  res.json(tasks);
});

tasksRouter.post('/', async (req, res) => {
  const input = taskInputSchema.parse(req.body);
  if (!input.title) { res.status(400).json({ error: 'Task title is required.' }); return; }
  const title = input.title;
  const task = await withDatabaseRetry(() => prisma.task.create({ data: {
    title, description: input.description ?? null, owner: input.owner ?? null,
    dueDate: input.dueDate ? new Date(input.dueDate) : null, priority: input.priority ?? 'MEDIUM',
    priorityReason: input.priorityReason ?? null, status: input.status ?? 'TODO', categoryId: input.categoryId ?? null,
  }, include: taskInclude }));
  res.status(201).json(task);
});

tasksRouter.get('/:id', async (req, res) => {
  const task = await prisma.task.findUnique({ where: { id: req.params.id }, include: taskInclude });
  if (!task) { res.status(404).json({ error: 'Task not found.' }); return; }
  res.json(task);
});

tasksRouter.patch('/:id', async (req, res) => {
  const input = taskInputSchema.partial().parse(req.body);
  const task = await prisma.task.update({ where: { id: req.params.id }, data: {
    ...input,
    ...(input.dueDate !== undefined ? { dueDate: input.dueDate ? new Date(input.dueDate) : null } : {}),
  }, include: taskInclude });
  res.json(task);
});

tasksRouter.delete('/:id', async (req, res) => {
  await prisma.task.delete({ where: { id: req.params.id } });
  res.status(204).end();
});
