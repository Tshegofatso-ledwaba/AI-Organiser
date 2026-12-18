import { Router } from 'express';
import multer from 'multer';
import pdfParse from 'pdf-parse';
import mammoth from 'mammoth';
import { fileTypeFromBuffer } from 'file-type';
import { prisma, withDatabaseRetry } from '../config/db.js';
import { analyseText } from '../services/ai.service.js';
import { saveAnalysis } from '../services/analysis-persistence.service.js';
import { noteInputSchema } from '../validations/schemas.js';

export const notesRouter = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024, files: 1 } });
const noteInclude = { category: true, tasks: { include: { task: { include: { category: true, sources: { include: { note: { select: { id: true, title: true } } } } } } } }, decisions: true, references: true, uncertainties: true, document: true } as const;

function generatedTitle(content: string) {
  const firstLine = content.split(/\r?\n/).map((line) => line.trim()).find(Boolean) || 'Untitled note';
  return firstLine.replace(/^#+\s*/, '').slice(0, 100);
}

async function processNote(noteId: string, content: string, categoryId?: string | null) {
  try {
    const result = await analyseText(content);
    return await saveAnalysis(noteId, result, categoryId);
  } catch (error) {
    await prisma.$transaction([
      prisma.note.update({ where: { id: noteId }, data: { processingStatus: 'FAILED' } }),
      prisma.document.updateMany({ where: { noteId }, data: { processingStatus: 'FAILED' } }),
    ]);
    throw error;
  }
}

notesRouter.get('/', async (req, res) => {
  const query = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const categoryId = typeof req.query.categoryId === 'string' ? req.query.categoryId : undefined;
  const dateFilter = typeof req.query.dateFilter === 'string' ? req.query.dateFilter : 'ALL';
  const now = new Date();
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  let createdAfter: Date | undefined;
  if (dateFilter === 'TODAY') createdAfter = start;
  if (dateFilter === '7_DAYS') createdAfter = new Date(start.getTime() - 6 * 24 * 60 * 60 * 1000);
  if (dateFilter === '30_DAYS') createdAfter = new Date(start.getTime() - 29 * 24 * 60 * 60 * 1000);
  const notes = await withDatabaseRetry(() => prisma.note.findMany({
    where: { ...(categoryId ? { categoryId } : {}), ...(createdAfter ? { createdAt: { gte: createdAfter } } : {}), ...(query ? { OR: [{ title: { contains: query, mode: 'insensitive' } }, { originalContent: { contains: query, mode: 'insensitive' } }] } : {}) },
    include: { category: true, _count: { select: { tasks: true } } }, orderBy: { updatedAt: 'desc' },
  }));
  res.json(notes);
});

notesRouter.post('/', async (req, res) => {
  const input = noteInputSchema.parse(req.body);
  const note = await withDatabaseRetry(() => prisma.note.create({ data: {
    title: input.title || generatedTitle(input.originalContent), originalContent: input.originalContent,
    sourceType: input.sourceType, categoryId: input.categoryId || null,
  } }));
  if (!input.analyze) {
    res.status(201).json(await prisma.note.findUniqueOrThrow({ where: { id: note.id }, include: noteInclude }));
    return;
  }
  try {
    res.status(201).json(await processNote(note.id, note.originalContent, note.categoryId));
  } catch (error) {
    res.status(201).json({ ...(await prisma.note.findUniqueOrThrow({ where: { id: note.id }, include: noteInclude })), analysisError: error instanceof Error ? error.message : 'Analysis failed.' });
  }
});

notesRouter.post('/upload', upload.single('file'), async (req, res) => {
  const file = req.file;
  if (!file) { res.status(400).json({ error: 'Choose a PDF, TXT, or DOCX file.' }); return; }
  const ext = file.originalname.toLowerCase().split('.').pop();
  let content = '';
  try {
    if (ext === 'pdf') {
      const detected = await fileTypeFromBuffer(file.buffer);
      if (detected?.mime !== 'application/pdf') throw new Error('The uploaded file is not a valid PDF.');
      content = (await pdfParse(file.buffer)).text;
    } else if (ext === 'docx') {
      const isZip = file.buffer[0] === 0x50 && file.buffer[1] === 0x4b;
      if (!isZip) throw new Error('The uploaded file is not a valid DOCX document.');
      content = (await mammoth.extractRawText({ buffer: file.buffer })).value;
    } else if (ext === 'txt') {
      if (file.buffer.includes(0)) throw new Error('The text file contains unsupported binary data.');
      content = file.buffer.toString('utf8');
    } else {
      throw new Error('Only PDF, TXT, and DOCX files are supported.');
    }
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Could not read this document.' });
    return;
  }
  if (!content.trim()) { res.status(400).json({ error: 'No readable text was found in the document.' }); return; }
  if (content.length > 100_000) { res.status(400).json({ error: 'Extracted text exceeds the 100,000 character limit.' }); return; }
  let note;
  let createError: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      note = await withDatabaseRetry(() => prisma.note.create({
    data: {
      title: typeof req.body.title === 'string' && req.body.title.trim() ? req.body.title.trim().slice(0, 180) : generatedTitle(content),
      originalContent: content, sourceType: 'UPLOAD',
        document: { create: { filename: file.originalname.slice(0, 255), mimeType: file.mimetype, sizeBytes: file.size } },
      },
      }));
      break;
    } catch (error) {
      createError = error;
      await new Promise((resolve) => setTimeout(resolve, 750 * (attempt + 1)));
    }
  }
  if (!note) throw createError instanceof Error ? createError : new Error('Could not save the uploaded document.');
  try {
    res.status(201).json(await processNote(note.id, content));
  } catch (error) {
    res.status(201).json({ ...(await prisma.note.findUniqueOrThrow({ where: { id: note.id }, include: noteInclude })), analysisError: error instanceof Error ? error.message : 'Analysis failed.' });
  }
});

notesRouter.post('/:id/analyse', async (req, res) => {
  const note = await prisma.note.findUnique({ where: { id: req.params.id } });
  if (!note) { res.status(404).json({ error: 'Note not found.' }); return; }
  try { res.json(await processNote(note.id, note.originalContent, note.categoryId)); }
  catch (error) { res.status(502).json({ error: error instanceof Error ? error.message : 'Analysis failed.', noteId: note.id }); }
});

notesRouter.get('/:id', async (req, res) => {
  const note = await prisma.note.findUnique({ where: { id: req.params.id }, include: noteInclude });
  if (!note) { res.status(404).json({ error: 'Note not found.' }); return; }
  res.json(note);
});

notesRouter.patch('/:id', async (req, res) => {
  const input = noteInputSchema.pick({ title: true, categoryId: true }).partial().parse(req.body);
  const note = await prisma.$transaction(async (tx) => {
    const updated = await tx.note.update({ where: { id: req.params.id }, data: input });
    if (input.categoryId !== undefined) {
      await tx.task.updateMany({
        where: { sources: { some: { noteId: req.params.id } } },
        data: { categoryId: input.categoryId },
      });
    }
    return tx.note.findUniqueOrThrow({ where: { id: updated.id }, include: noteInclude });
  });
  res.json(note);
});

notesRouter.delete('/:id', async (req, res) => {
  const sources = await prisma.taskSource.findMany({ where: { noteId: req.params.id }, select: { taskId: true } });
  await prisma.$transaction(async (tx) => {
    if (sources.length) await tx.task.deleteMany({ where: { id: { in: sources.map((source) => source.taskId) }, sources: { every: { noteId: req.params.id } } } });
    await tx.note.delete({ where: { id: req.params.id } });
  });
  res.status(204).end();
});
