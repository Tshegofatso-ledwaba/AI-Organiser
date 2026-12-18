import { PrismaClient } from '@prisma/client';

export const prisma = new PrismaClient();

export async function withDatabaseRetry<T>(operation: () => Promise<T>, attempts = 3): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt < attempts; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      const candidate = error as { code?: string; message?: string };
      const retryable = candidate.code === 'P1001'
        || candidate.code === 'P2024'
        || /can't reach database|connection pool|timed out fetching/i.test(candidate.message || '');
      if (!retryable || attempt === attempts - 1) break;
      await new Promise((resolve) => setTimeout(resolve, 750 * (attempt + 1)));
    }
  }
  throw lastError;
}
