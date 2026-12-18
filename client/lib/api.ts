import type { Category, Note, NoteSummary, Overview, Task } from '@/types';

const configuredApiUrl = process.env.NEXT_PUBLIC_API_URL?.trim().replace(/\/+$/, '');
const API_URL = configuredApiUrl
  ? (/\/api$/i.test(configuredApiUrl) ? configuredApiUrl : `${configuredApiUrl}/api`)
  : (process.env.NODE_ENV === 'development' ? 'http://localhost:4000/api' : '');

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  if (!API_URL) {
    throw new Error('Organiser API is not configured for this deployment. Set NEXT_PUBLIC_API_URL to your deployed backend URL ending in /api, then redeploy the frontend.');
  }
  if (typeof window !== 'undefined' && !['localhost', '127.0.0.1'].includes(window.location.hostname)) {
    try {
      const apiHost = new URL(API_URL).hostname;
      if (['localhost', '127.0.0.1'].includes(apiHost)) {
        throw new Error('The deployed frontend is pointing to localhost. Set NEXT_PUBLIC_API_URL to your deployed backend URL ending in /api, then redeploy.');
      }
    } catch (error) {
      if (error instanceof Error && error.message.startsWith('The deployed frontend')) throw error;
    }
  }
  let response: Response;
  try { response = await fetch(`${API_URL}${path}`, { ...options, headers: { ...(options?.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }), ...options?.headers }, cache: 'no-store' }); }
  catch { throw new Error('Can’t reach the Organiser API. Start the server and check NEXT_PUBLIC_API_URL.'); }
  const body = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) throw new Error(body?.error || `Request failed (${response.status}).`);
  return body as T;
}

export const api = {
  overview: () => request<Overview>('/dashboard/overview'),
  briefing: () => request<{ title: string; items: string[] }>('/dashboard/briefing'),
  notes: (q = '', dateFilter = 'ALL') => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (dateFilter !== 'ALL') params.set('dateFilter', dateFilter);
    const query = params.size ? `?${params.toString()}` : '';
    return request<NoteSummary[]>(`/notes${query}`);
  },
  note: (id: string) => request<Note>(`/notes/${id}`),
  createNote: (data: { title?: string; originalContent: string; sourceType: 'PASTED' | 'MANUAL'; analyze: boolean; categoryId?: string }) => request<Note>('/notes', { method: 'POST', body: JSON.stringify(data) }),
  upload: (file: File, title: string) => { const form = new FormData(); form.append('file', file); if (title) form.append('title', title); return request<Note>('/notes/upload', { method: 'POST', body: form }); },
  analyse: (id: string) => request<Note>(`/notes/${id}/analyse`, { method: 'POST' }),
  updateNote: (id: string, data: object) => request<Note>(`/notes/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteNote: (id: string) => request<void>(`/notes/${id}`, { method: 'DELETE' }),
  tasks: () => request<Task[]>('/tasks'),
  createTask: (data: object) => request<Task>('/tasks', { method: 'POST', body: JSON.stringify(data) }),
  updateTask: (id: string, data: object) => request<Task>(`/tasks/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteTask: (id: string) => request<void>(`/tasks/${id}`, { method: 'DELETE' }),
  categories: () => request<Category[]>('/categories'),
  createCategory: (name: string) => request<Category>('/categories', { method: 'POST', body: JSON.stringify({ name }) }),
  updateCategory: (id: string, name: string) => request<Category>(`/categories/${id}`, { method: 'PATCH', body: JSON.stringify({ name }) }),
  deleteCategory: (id: string) => request<void>(`/categories/${id}`, { method: 'DELETE' }),
};
