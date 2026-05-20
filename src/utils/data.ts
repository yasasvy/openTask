import type { Task, TaskStatus, TaskPriority } from '../types'

export function randomInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

export function randomStatus(current: TaskStatus): TaskStatus {
  const all: TaskStatus[] = ['todo', 'in-progress', 'done']
  const others = all.filter((s) => s !== current)
  return others[randomInt(0, others.length - 1)]
}

export function createSeededTasks(size: number): Task[] {
  const starters: Task[] = [
    {
      id: '1',
      title: 'Implement authentication',
      description: 'Add JWT-based auth',
      status: 'todo',
      priority: 'high',
      assignee: 'John Doe',
      tags: ['backend', 'security'],
      createdAt: '2024-11-20T10:00:00Z',
    },
    {
      id: '2',
      title: 'Design new landing page',
      description: 'Create mockups for homepage redesign',
      status: 'in-progress',
      priority: 'medium',
      assignee: 'Jane Smith',
      tags: ['design', 'frontend'],
      createdAt: '2024-11-19T14:30:00Z',
    },
    {
      id: '3',
      title: 'Fix payment gateway bug',
      description: 'Users unable to complete checkout',
      status: 'todo',
      priority: 'high',
      assignee: 'John Doe',
      tags: ['backend', 'urgent'],
      createdAt: '2024-11-21T09:15:00Z',
    },
  ]

  const assignees = ['John Doe', 'Jane Smith', 'Mila Johnson', 'Noah Kim', 'Ari Patel', 'Liam Nguyen']
  const verbs = ['Refactor', 'Ship', 'Audit', 'Stabilize', 'Review', 'Improve']
  const subjects = ['notifications flow', 'reporting dashboard', 'checkout latency', 'profile editor', 'search indexing', 'analytics pipeline']
  const descriptions = [
    'Tighten edge-case handling for the release train.',
    'Prepare the feature for customer rollout and QA sign-off.',
    'Investigate regressions reported by the support team.',
    'Clean up implementation details before final review.',
  ]
  const tags = ['frontend', 'backend', 'design', 'ops', 'urgent', 'qa']
  const priorities: TaskPriority[] = ['low', 'medium', 'high']
  const statuses: TaskStatus[] = ['todo', 'in-progress', 'done']

  const generated = Array.from({ length: Math.max(size - starters.length, 0) }, (_, i) => ({
    id: String(i + 4),
    title: `${verbs[i % verbs.length]} ${subjects[i % subjects.length]}`,
    description: descriptions[i % descriptions.length],
    status: statuses[i % statuses.length],
    priority: priorities[i % priorities.length],
    assignee: assignees[i % assignees.length],
    tags: [tags[i % tags.length], tags[(i + 2) % tags.length]],
    createdAt: new Date(Date.now() - i * 86_400_000).toISOString(),
  }))

  return [...starters, ...generated]
}
