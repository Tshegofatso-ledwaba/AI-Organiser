import { z } from 'zod';

export const noteInputSchema = z.object({
  title: z.string().trim().max(180).optional(),
  originalContent: z.string().trim().min(1).max(100_000),
  sourceType: z.enum(['PASTED', 'MANUAL']).default('PASTED'),
  categoryId: z.string().optional().nullable(),
  analyze: z.boolean().default(true),
});

export const taskInputSchema = z.object({
  title: z.string().trim().min(1).max(240).optional(),
  description: z.string().max(10_000).nullable().optional(),
  owner: z.string().max(160).nullable().optional(),
  dueDate: z.string().datetime().nullable().optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
  priorityReason: z.string().max(1000).nullable().optional(),
  status: z.enum(['TODO', 'IN_PROGRESS', 'COMPLETED']).optional(),
  categoryId: z.string().nullable().optional(),
});

export const categorySchema = z.object({ name: z.string().trim().min(1).max(40) });

export const analysisSchema = z.object({
  summary: z.string().min(1).max(2000),
  suggestedCategory: z.string().min(1).max(40),
  tasks: z.array(z.object({
    title: z.string().min(1).max(240),
    description: z.string().max(2000).nullable(),
    owner: z.string().max(160).nullable(),
    dueDate: z.string().datetime().nullable(),
    dueDateText: z.string().max(100).nullable(),
    priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']),
    priorityReason: z.string().max(500),
    supportingText: z.string().min(1).max(1000),
  })).max(40),
  decisions: z.array(z.string().min(1).max(1000)).max(30),
  references: z.array(z.string().min(1).max(1000)).max(30),
  uncertainties: z.array(z.string().min(1).max(500)).max(20),
});

export type Analysis = z.infer<typeof analysisSchema>;
