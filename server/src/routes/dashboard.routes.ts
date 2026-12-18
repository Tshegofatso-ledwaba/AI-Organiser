import { Router } from 'express';
import { prisma, withDatabaseRetry } from '../config/db.js';

export const dashboardRouter = Router();

dashboardRouter.get('/overview', async (_req, res) => {
  const now = new Date();
  const start = new Date(now); start.setHours(0, 0, 0, 0);
  const end = new Date(start); end.setDate(end.getDate() + 1);
  const [notes, activeTasks, dueToday, overdue, completed, upcoming, recentNotes] = await withDatabaseRetry(() => Promise.all([
    prisma.note.count(),
    prisma.task.count({ where: { status: { not: 'COMPLETED' } } }),
    prisma.task.count({ where: { status: { not: 'COMPLETED' }, dueDate: { gte: start, lt: end } } }),
    prisma.task.count({ where: { status: { not: 'COMPLETED' }, dueDate: { lt: start } } }),
    prisma.task.count({ where: { status: 'COMPLETED' } }),
    prisma.task.findMany({ where: { status: { not: 'COMPLETED' }, dueDate: { gte: start } }, include: { category: true, sources: { include: { note: { select: { id: true, title: true } } } } }, orderBy: { dueDate: 'asc' }, take: 6 }),
    prisma.note.findMany({ include: { category: true }, orderBy: { updatedAt: 'desc' }, take: 5 }),
  ]));
  res.json({ notes, activeTasks, dueToday, overdue, completed, upcoming, recentNotes });
});

dashboardRouter.get('/briefing', async (_req, res) => {
  const now = new Date(); const start = new Date(now); start.setHours(0, 0, 0, 0);
  const end = new Date(start); end.setDate(end.getDate() + 1);
  const [overdue, today, unassigned, upcoming] = await withDatabaseRetry(() => Promise.all([
    prisma.task.findMany({ where: { status: { not: 'COMPLETED' }, dueDate: { lt: start } }, select: { title: true, dueDate: true }, take: 4, orderBy: { dueDate: 'asc' } }),
    prisma.task.findMany({ where: { status: { not: 'COMPLETED' }, dueDate: { gte: start, lt: end } }, select: { title: true } }),
    prisma.task.count({ where: { status: { not: 'COMPLETED' }, owner: null } }),
    prisma.task.findMany({ where: { status: { not: 'COMPLETED' }, dueDate: { gte: end } }, select: { title: true, dueDate: true }, take: 3, orderBy: { dueDate: 'asc' } }),
  ]));
  const items = [
    ...overdue.map((task) => `Overdue: ${task.title}${task.dueDate ? ` (due ${task.dueDate.toLocaleDateString()})` : ''}`),
    ...today.map((task) => `Due today: ${task.title}`),
    ...(unassigned ? [`${unassigned} active task${unassigned === 1 ? '' : 's'} without an assigned owner.`] : []),
    ...upcoming.map((task) => `Coming up: ${task.title}${task.dueDate ? ` (${task.dueDate.toLocaleDateString()})` : ''}`),
  ];
  res.json({ title: items.length ? 'A clear view of what needs attention.' : 'You’re all caught up.', items: items.slice(0, 8) });
});
