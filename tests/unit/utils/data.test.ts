import { describe, expect, it, vi } from 'vitest'

import { mockTasks, starterMockTasks } from '../../fixtures/mockTasks'
import { createSeededTasks, randomStatus } from '../../../src/utils/data'

describe('createSeededTasks', () => {
  it('returns the requested number of tasks and preserves starter tasks', () => {
    const tasks = createSeededTasks(5)

    expect(tasks).toHaveLength(5)
    expect(tasks.slice(0, 3)).toEqual(starterMockTasks)
  })

  it('does not generate a negative number of tasks when size is below starters', () => {
    const tasks = createSeededTasks(2)

    expect(tasks).toHaveLength(3)
  })

  it('exposes a shared mock fixture with 28 stable tasks for tests', () => {
    expect(mockTasks).toHaveLength(28)
    expect(mockTasks.slice(0, 3)).toEqual(starterMockTasks)
    expect(mockTasks[27]).toMatchObject({
      id: '28',
      assignee: 'John Doe',
      status: 'todo',
    })
  })
})

describe('randomStatus', () => {
  it('never returns the current status', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)

    expect(randomStatus('todo')).not.toBe('todo')
    expect(randomStatus('in-progress')).not.toBe('in-progress')
    expect(randomStatus('done')).not.toBe('done')

    vi.restoreAllMocks()
  })
})