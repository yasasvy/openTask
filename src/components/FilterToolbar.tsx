import type { RefObject } from 'react'
import type { TaskPriority } from '../types'

interface FilterToolbarProps {
  search: string
  assigneeFilter: string
  priorityFilter: 'all' | TaskPriority
  assignees: string[]
  theme: 'light' | 'dark'
  searchInputRef?: RefObject<HTMLInputElement | null>
  onSearch: (value: string) => void
  onAssigneeChange: (value: string) => void
  onPriorityChange: (value: 'all' | TaskPriority) => void
  onNewTask: () => void
  onThemeToggle: () => void
}

export default function FilterToolbar({
  search,
  assigneeFilter,
  priorityFilter,
  assignees,
  theme,
  searchInputRef,
  onSearch,
  onAssigneeChange,
  onPriorityChange,
  onNewTask,
  onThemeToggle,
}: FilterToolbarProps) {
  return (
    <section className="toolbar" aria-label="Filters and actions">
      <label>
        Search
        <input
          ref={searchInputRef}
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          placeholder="Title or description"
          title="Focus search: Ctrl/Cmd+K"
        />
      </label>
      <label>
        Assignee
        <select value={assigneeFilter} onChange={(e) => onAssigneeChange(e.target.value)}>
          <option value="all">All</option>
          {assignees.map((a) => (
            <option key={a} value={a}>{a}</option>
          ))}
        </select>
      </label>
      <label>
        Priority
        <select value={priorityFilter} onChange={(e) => onPriorityChange(e.target.value as 'all' | TaskPriority)}>
          <option value="all">All</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>
      </label>
      <button type="button" className="new-task-button" onClick={onNewTask} title="New task: N">
        + New Task
      </button>
      <button
        type="button"
        className="theme-toggle"
        onClick={onThemeToggle}
        title="Toggle theme: Ctrl/Cmd+Shift+L"
      >
        {theme === 'light' ? 'Dark' : 'Light'}
      </button>
      <p className="toolbar-shortcut-hint">
        Shortcuts: <kbd>Ctrl/Cmd+K</kbd> search, <kbd>N</kbd> new task, <kbd>Esc</kbd> close,
        <kbd>Ctrl/Cmd+Enter</kbd> save, <kbd>Ctrl/Cmd+Z</kbd> undo, <kbd>Ctrl/Cmd+Shift+Z</kbd> redo,
        <kbd>Ctrl/Cmd+Shift+L</kbd> theme
      </p>
    </section>
  )
}
