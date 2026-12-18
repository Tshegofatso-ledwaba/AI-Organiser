import { ProcessingStatus } from '@prisma/client';
import { prisma } from '../config/db.js';
import type { Analysis } from '../validations/schemas.js';

export async function saveAnalysis(noteId: string, analysis: Analysis, chosenCategoryId?: string | null) {
  const note = await prisma.note.findUniqueOrThrow({ where: { id: noteId } });
  const category = chosenCategoryId
    ? await prisma.category.findUnique({ where: { id: chosenCategoryId } })
    : await prisma.category.findFirst({ where: { name: { equals: analysis.suggestedCategory, mode: 'insensitive' } } });
  const effectiveCategory = category ?? await prisma.category.findFirst({ where: { name: 'Work' } });

  const oldSources = await prisma.taskSource.findMany({ where: { noteId }, select: { taskId: true } });
  await prisma.taskSource.deleteMany({ where: { noteId } });
  const oldTaskIds = oldSources.map((source) => source.taskId);
  if (oldTaskIds.length) {
    await prisma.task.deleteMany({ where: { id: { in: oldTaskIds }, sources: { none: {} } } });
  }

  await prisma.decision.deleteMany({ where: { noteId } });
  await prisma.referenceInfo.deleteMany({ where: { noteId } });
  await prisma.uncertainty.deleteMany({ where: { noteId } });

  await prisma.note.update({
    where: { id: noteId },
    data: { summary: analysis.summary, processingStatus: ProcessingStatus.PROCESSED, categoryId: note.categoryId ?? effectiveCategory?.id ?? null },
  });
  await prisma.document.updateMany({ where: { noteId }, data: { processingStatus: ProcessingStatus.PROCESSED } });

  for (const extracted of analysis.tasks) {
    await prisma.task.create({
      data: {
        title: extracted.title,
        description: extracted.description,
        owner: extracted.owner,
        dueDate: extracted.dueDate ? new Date(extracted.dueDate) : null,
        dueDateText: extracted.dueDateText,
        priority: extracted.priority,
        priorityReason: extracted.priorityReason,
        categoryId: effectiveCategory?.id ?? note.categoryId,
        sources: { create: { noteId, supportingText: extracted.supportingText } },
      },
    });
  }
  if (analysis.decisions.length) await prisma.decision.createMany({ data: analysis.decisions.map((description) => ({ noteId, description })) });
  if (analysis.references.length) await prisma.referenceInfo.createMany({ data: analysis.references.map((description) => ({ noteId, description })) });
  if (analysis.uncertainties.length) await prisma.uncertainty.createMany({ data: analysis.uncertainties.map((description) => ({ noteId, description })) });

  return prisma.note.findUniqueOrThrow({
    where: { id: noteId },
    include: { category: true, tasks: { include: { task: { include: { category: true, sources: { include: { note: { select: { id: true, title: true } } } } } } } }, decisions: true, references: true, uncertainties: true, document: true },
  });
}
