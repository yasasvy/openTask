export type TaskStatus = 'todo' | 'in-progress' | 'done'
export type TaskPriority = 'low' | 'medium' | 'high'

export interface Task {
  id: string
  title: string
  description: string
  status: TaskStatus
  priority: TaskPriority
  assignee: string
  tags: string[]
  createdAt: string
}

export interface TaskDraft {
  title: string
  description: string
  assignee: string
  priority: TaskPriority
  tags: string
}

export interface Toast {
  id: string
  message: string
  type: 'info' | 'error'
}

export interface HistoryEntry {
  id: string
  before: Task[]
  after: Task[]
  undoLabel: string
  redoLabel: string
}

export const STATUS_ORDER: TaskStatus[] = ['todo', 'in-progress', 'done']

export const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: 'Todo',
  'in-progress': 'In Progress',
  done: 'Done',
}

export const PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
}
