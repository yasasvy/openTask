import { describe, expect, it } from 'vitest'

import { mockTasks } from '../../fixtures/mockTasks'
import {
  createDraftFromTask,
  filterTasks,
  groupTasksByStatus,
  parseDraftTags,
} from '../../../src/utils/taskBoard'

describe('taskBoard app logic', () => {
  it('filters tasks by search, assignee, and priority together', () => {
    const filtered = filterTasks(mockTasks, {
      search: 'authentication',
      assigneeFilter: 'John Doe',
      priorityFilter: 'high',
    })

    expect(filtered).toEqual([mockTasks[0]])
  })

  it('groups filtered tasks by status', () => {
    const grouped = groupTasksByStatus(mockTasks)

    expect(grouped.todo.every((task) => task.status === 'todo')).toBe(true)
    expect(grouped['in-progress'].every((task) => task.status === 'in-progress')).toBe(true)
    expect(grouped.done.every((task) => task.status === 'done')).toBe(true)
    expect(grouped.todo.length + grouped['in-progress'].length + grouped.done.length).toBe(mockTasks.length)
  })

  it('creates and parses draft values consistently', () => {
    const draft = createDraftFromTask(mockTasks[0])

    expect(draft).toEqual({
      title: 'Implement authentication',
      description: 'Add JWT-based auth',
      assignee: 'John Doe',
      priority: 'high',
      tags: 'backend, security',
    })
    expect(parseDraftTags(' Backend, urgent, , QA ')).toEqual(['backend', 'urgent', 'qa'])
  })
})