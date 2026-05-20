import { useState, type ReactNode } from 'react'
import { useDroppable } from '@dnd-kit/core'
import type { Task, TaskStatus } from '../types'
import { STATUS_LABELS } from '../types'
import { TaskCard } from './TaskCard'

interface VirtualizedTaskListProps {
  tasks: Task[]
  pendingTaskIds: Record<string, true>
  onOpenEdit: (taskId: string) => void
  rowHeight: number
}

export function VirtualizedTaskList({ tasks, pendingTaskIds, onOpenEdit, rowHeight }: VirtualizedTaskListProps) {
  const viewportHeight = 560  // height of the visible scroll container
  const [scrollTop, setScrollTop] = useState(0)

  // only render cards within the visible range plus 4 rows of overscan above/below
  // so cards are already in the DOM before the user scrolls to them
  const start = Math.max(0, Math.floor(scrollTop / rowHeight) - 4)
  const end = Math.min(tasks.length, Math.ceil((scrollTop + viewportHeight) / rowHeight) + 4)

  return (
    <div
      className="task-list"
      style={{ height: `${viewportHeight}px` }}
      onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
    >
      {/* full virtual height so the scrollbar reflects total content size,
          even though only a slice of cards actually exist in the DOM */}
      <div className="virtual-inner" style={{ height: `${tasks.length * rowHeight}px` }}>
        {tasks.slice(start, end).map((task, offset) => (
          <TaskCard
            key={task.id}
            task={task}
            top={(start + offset) * rowHeight}
            pending={!!pendingTaskIds[task.id]}
            onOpenEdit={onOpenEdit}
          />
        ))}
      </div>
    </div>
  )
}

interface DroppableColumnProps {
  status: TaskStatus
  count: number
  children: ReactNode
}

export function DroppableColumn({ status, count, children }: DroppableColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: status })
  return (
    <article ref={setNodeRef} className={`column-card${isOver ? ' drag-over' : ''}`}>
      <header className="column-header">
        <div>
          <h2>{STATUS_LABELS[status]}</h2>
          <p>{count.toLocaleString()} tasks</p>
        </div>
        <span className={`column-indicator ${status}`} />
      </header>
      {children}
    </article>
  )
}
