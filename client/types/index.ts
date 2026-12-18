export type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'COMPLETED';
export interface Category { id: string; name: string; isCustom: boolean }
export interface NoteSummary { id: string; title: string; summary: string | null; originalContent?: string; sourceType: 'PASTED' | 'MANUAL' | 'UPLOAD'; processingStatus: 'PENDING' | 'PROCESSED' | 'FAILED'; category?: Category | null; categoryId?: string | null; updatedAt: string; createdAt: string; _count?: { tasks: number } }
export interface Note extends NoteSummary {
  originalContent: string;
  tasks: { id: string; task: Task; supportingText: string }[];
  decisions: { id: string; description: string }[];
  references: { id: string; description: string }[];
  uncertainties: { id: string; description: string }[];
  document?: { filename: string; mimeType: string; sizeBytes: number } | null;
  analysisError?: string;
}
export interface Task {
  id: string; title: string; description: string | null; owner: string | null; dueDate: string | null; dueDateText?: string | null;
  priority: Priority; priorityReason: string | null; status: TaskStatus; category?: Category | null;
  sources: { id: string; supportingText: string; note: { id: string; title: string } }[]; createdAt: string;
}
export interface Overview {
  notes: number; activeTasks: number; dueToday: number; overdue: number; completed: number;
  upcoming: Task[]; recentNotes: NoteSummary[];
}
