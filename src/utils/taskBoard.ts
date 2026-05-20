import type { Task, TaskDraft, TaskPriority, TaskStatus } from '../types'

interface TaskFilters {
  search: string
  assigneeFilter: string
  priorityFilter: 'all' | TaskPriority
}

export function filterTasks(tasks: Task[], filters: TaskFilters) {
  const query = filters.search.trim().toLowerCase()

  return tasks.filter((task) => {
    if (filters.assigneeFilter !== 'all' && task.assignee !== filters.assigneeFilter) {
      return false
    }

    if (filters.priorityFilter !== 'all' && task.priority !== filters.priorityFilter) {
      return false
    }

    if (!query) {
      return true
    }

    return (
      task.title.toLowerCase().includes(query) ||
      task.description.toLowerCase().includes(query)
    )
  })
}

export function groupTasksByStatus(tasks: Task[]) {
  const grouped: Record<TaskStatus, Task[]> = {
    todo: [],
    'in-progress': [],
    done: [],
  }

  for (const task of tasks) {
    grouped[task.status].push(task)
  }

  return grouped
}

export function createDraftFromTask(task: Task): TaskDraft {
  return {
    title: task.title,
    description: task.description,
    assignee: task.assignee,
    priority: task.priority,
    tags: task.tags.join(', '),
  }
}

export function parseDraftTags(tags: string) {
  return tags
    .split(',')
    .map((tag) => tag.trim().toLowerCase())
    .filter(Boolean)
}