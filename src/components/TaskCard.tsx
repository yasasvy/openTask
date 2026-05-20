import { memo, useEffect, useRef } from 'react'
import { useDraggable } from '@dnd-kit/core'
import type { Task } from '../types'
import { PRIORITY_LABELS } from '../types'

interface TaskCardProps {
  task: Task
  top: number
  pending: boolean
  onOpenEdit: (taskId: string) => void
}

export const TaskCard = memo(function TaskCard({ task, top, pending, onOpenEdit }: TaskCardProps) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: task.id })
  const longPressTimerRef = useRef<number | null>(null)
  const touchStartRef = useRef<{ x: number; y: number } | null>(null)

  function clearLongPressTimer() {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current)
      longPressTimerRef.current = null
    }
  }

  useEffect(() => clearLongPressTimer, [])

  function handleTouchStart(event: React.TouchEvent<HTMLElement>) {
    const touch = event.touches[0]
    touchStartRef.current = { x: touch.clientX, y: touch.clientY }
    clearLongPressTimer()
    // Long press is the mobile edit gesture; dragging still wins if the finger moves.
    longPressTimerRef.current = window.setTimeout(() => {
      longPressTimerRef.current = null
      onOpenEdit(task.id)
    }, 450)
  }

  function handleTouchMove(event: React.TouchEvent<HTMLElement>) {
    const start = touchStartRef.current
    if (!start) {
      return
    }

    const touch = event.touches[0]
    const movedX = Math.abs(touch.clientX - start.x)
    const movedY = Math.abs(touch.clientY - start.y)

    if (movedX > 8 || movedY > 8) {
      clearLongPressTimer()
    }
  }

  function handleTouchEnd() {
    touchStartRef.current = null
    clearLongPressTimer()
  }

  return (
    <article
      ref={setNodeRef}
      className="task-card"
      // card is absolutely positioned by the virtualizer; fade to near-invisible
      // while dragging — the actual moving visual is the DragOverlayCard portal
      style={{ top: `${top}px`, ...(isDragging ? { opacity: 0.15 } : {}) }}
      {...listeners}
      {...attributes}
      onDoubleClick={() => onOpenEdit(task.id)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
    >
      <div className="task-topline">
        <span className={`priority-pill ${task.priority}`}>{PRIORITY_LABELS[task.priority]}</span>
        <time dateTime={task.createdAt}>{new Date(task.createdAt).toLocaleDateString()}</time>
      </div>
      <h3>{task.title}</h3>
      <p>{task.description}</p>
      <footer className="task-footer">
        <span className="assignee-chip">{task.assignee}</span>
        <div className="tag-group">
          {task.tags.slice(0, 2).map((tag) => (
            <span key={tag} className="tag-chip">#{tag}</span>
          ))}
        </div>
      </footer>
      {pending ? <span className="pending-chip">Syncing...</span> : null}
    </article>
  )
})

export function DragOverlayCard({ task }: { task: Task }) {
  return (
    <article
      className="task-card"
      style={{ position: 'relative', top: 0, cursor: 'grabbing', boxShadow: '0 12px 32px rgba(0,0,0,0.22)' }}
    >
      <div className="task-topline">
        <span className={`priority-pill ${task.priority}`}>{PRIORITY_LABELS[task.priority]}</span>
        <time dateTime={task.createdAt}>{new Date(task.createdAt).toLocaleDateString()}</time>
      </div>
      <h3>{task.title}</h3>
      <p>{task.description}</p>
      <footer className="task-footer">
        <span className="assignee-chip">{task.assignee}</span>
        <div className="tag-group">
          {task.tags.slice(0, 2).map((tag) => (
            <span key={tag} className="tag-chip">#{tag}</span>
          ))}
        </div>
      </footer>
    </article>
  )
}
