import { describe, expect, it } from 'vitest';
import { analysisSchema, noteInputSchema, taskInputSchema } from './schemas.js';

const validAnalysis = {
  summary: 'The team discussed a proposal.', suggestedCategory: 'Meetings',
  tasks: [{ title: 'Finish proposal', description: null, owner: null, dueDate: null, dueDateText: 'Friday', priority: 'HIGH', priorityReason: 'Explicit near-term deadline.', supportingText: 'We need to finish the proposal by Friday.' }],
  decisions: ['The team chose PostgreSQL.'], references: ['Client prefers PDF.'], uncertainties: ['The year for Friday is unspecified.'],
};

describe('NEXUS request and AI validation', () => {
  it('accepts a note without a forced title', () => {
    expect(noteInputSchema.safeParse({ originalContent: 'Please review this.' }).success).toBe(true);
  });
  it('rejects empty note content', () => {
    expect(noteInputSchema.safeParse({ originalContent: ' ' }).success).toBe(false);
  });
  it('preserves unknown owner and due date as null', () => {
    const result = analysisSchema.parse(validAnalysis);
    expect(result.tasks[0]?.owner).toBeNull();
    expect(result.tasks[0]?.dueDate).toBeNull();
  });
  it('rejects malformed priority from the AI', () => {
    expect(analysisSchema.safeParse({ ...validAnalysis, tasks: [{ ...validAnalysis.tasks[0], priority: 'CRITICAL' }] }).success).toBe(false);
  });
  it('validates task status changes', () => {
    expect(taskInputSchema.safeParse({ status: 'COMPLETED' }).success).toBe(true);
    expect(taskInputSchema.safeParse({ status: 'DONE' }).success).toBe(false);
  });
});
