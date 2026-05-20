import type { Task, TaskPriority, TaskStatus } from '../../src/types'

export const starterMockTasks: Task[] = [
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
const subjects = [
  'notifications flow',
  'reporting dashboard',
  'checkout latency',
  'profile editor',
  'search indexing',
  'analytics pipeline',
]
const descriptions = [
  'Tighten edge-case handling for the release train.',
  'Prepare the feature for customer rollout and QA sign-off.',
  'Investigate regressions reported by the support team.',
  'Clean up implementation details before final review.',
]
const tags = ['frontend', 'backend', 'design', 'ops', 'urgent', 'qa']
const priorities: TaskPriority[] = ['low', 'medium', 'high']
const statuses: TaskStatus[] = ['todo', 'in-progress', 'done']
const generatedTaskBaseDate = Date.parse('2024-12-01T00:00:00Z')

export const mockTasks: Task[] = [
  ...starterMockTasks,
  ...Array.from({ length: 25 }, (_, index) => ({
    id: String(index + 4),
    title: `${verbs[index % verbs.length]} ${subjects[index % subjects.length]}`,
    description: descriptions[index % descriptions.length],
    status: statuses[index % statuses.length],
    priority: priorities[index % priorities.length],
    assignee: assignees[index % assignees.length],
    tags: [tags[index % tags.length], tags[(index + 2) % tags.length]],
    createdAt: new Date(generatedTaskBaseDate - index * 86_400_000).toISOString(),
  })),
]