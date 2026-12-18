import { Router } from 'express';
import { prisma, withDatabaseRetry } from '../config/db.js';
import { categorySchema } from '../validations/schemas.js';

export const categoriesRouter = Router();
categoriesRouter.get('/', async (_req, res) => res.json(await withDatabaseRetry(() => prisma.category.findMany({ orderBy: { name: 'asc' } }))));
categoriesRouter.post('/', async (req, res) => {
  const input = categorySchema.parse(req.body);
  const category = await withDatabaseRetry(() => prisma.category.create({ data: { name: input.name, isCustom: true } }));
  res.status(201).json(category);
});
categoriesRouter.patch('/:id', async (req, res) => {
  const input = categorySchema.parse(req.body);
  const category = await prisma.category.update({ where: { id: req.params.id }, data: { name: input.name } });
  res.json(category);
});
categoriesRouter.delete('/:id', async (req, res) => {
  const category = await prisma.category.findUnique({ where: { id: req.params.id } });
  if (category && !category.isCustom) { res.status(400).json({ error: 'Default categories cannot be deleted.' }); return; }
  await prisma.category.delete({ where: { id: req.params.id } });
  res.status(204).end();
});
