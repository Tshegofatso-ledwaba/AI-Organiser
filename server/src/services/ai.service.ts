import { GoogleGenAI } from '@google/genai';
import { analysisSchema, type Analysis } from '../validations/schemas.js';

const outputShape = `{
  "summary": "concise summary",
  "suggestedCategory": "one of Work, Personal, Meetings, Projects, Learning, Administration or a sensible existing category",
  "tasks": [{"title":"action","description":null,"owner":null,"dueDate":null,"dueDateText":null,"priority":"LOW|MEDIUM|HIGH|URGENT","priorityReason":"brief reason","supportingText":"verbatim supporting source sentence"}],
  "decisions": ["confirmed decision or commitment, not an action"],
  "references": ["useful non-actionable preference or fact"],
  "uncertainties": ["important ambiguity or missing detail"]
}`;

function isRetryableProviderError(error: unknown) {
  if (!error || typeof error !== 'object') return false;
  const candidate = error as { code?: number; status?: string; message?: string };
  return candidate.code === 429
    || candidate.code === 503
    || candidate.status === 'UNAVAILABLE'
    || candidate.status === 'RESOURCE_EXHAUSTED'
    || /high demand|temporar|rate limit|overloaded/i.test(candidate.message || '');
}

async function wait(milliseconds: number) {
  await new Promise((resolve) => setTimeout(resolve, milliseconds));
}

export async function analyseText(content: string): Promise<Analysis> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('AI is not configured. Add GEMINI_API_KEY to server/.env to analyse notes.');
  const ai = new GoogleGenAI({ apiKey });
  const today = new Date().toISOString().slice(0, 10);
  const timeoutMilliseconds = Number(process.env.GEMINI_REQUEST_TIMEOUT_MS) || 20_000;
  let response;
  let providerError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const generateRequest = ai.models.generateContent({
    model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
    contents: `You are NEXUS, a careful personal knowledge assistant. Return only valid JSON matching this shape exactly: ${outputShape}\n\nRules: only extract genuine actions as tasks. A decision, preference, possibility, or discussion is not a task. Never infer an owner or deadline; use null unless explicitly stated. Resolve relative dates only when unambiguous using reference date ${today}; otherwise dueDate must be null and retain the wording in dueDateText. dueDate must be an ISO 8601 timestamp or null. Owner must be the explicitly assigned person, not a person merely mentioned. Keep supportingText verbatim and concise. Keep priorities cautious and explain the recommendation. Include no unsupported facts.\n\nSource note:\n${content}`,
        config: { responseMimeType: 'application/json', temperature: 0.1 },
      });
      response = await Promise.race([
        generateRequest,
        new Promise<never>((_, reject) => setTimeout(() => reject(new Error('The AI request timed out.')), timeoutMilliseconds)),
      ]);
      break;
    } catch (error) {
      providerError = error;
      if (!isRetryableProviderError(error) || attempt === 1) break;
      await wait(500 * (attempt + 1));
    }
  }
  if (!response) {
    if (isRetryableProviderError(providerError)) {
      throw new Error('The AI service is temporarily busy. Please retry the analysis.');
    }
    throw providerError instanceof Error ? providerError : new Error('The AI provider could not complete analysis.');
  }
  const raw = response.text;
  if (!raw) throw new Error('The AI provider returned an empty response.');
  let parsed: unknown;
  try { parsed = JSON.parse(raw); }
  catch { throw new Error('The AI provider returned invalid JSON. Please retry.'); }
  const validated = analysisSchema.safeParse(parsed);
  if (!validated.success) throw new Error('The AI response did not match the required format. Please retry.');
  return validated.data;
}
