import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { DndContext, DragOverlay, PointerSensor, useSensor, useSensors, type DragEndEvent, type DragStartEvent } from '@dnd-kit/core'
import './App.css'

import type { TaskStatus, TaskPriority, Toast } from './types'
import { STATUS_ORDER } from './types'
import { createSeededTasks } from './utils/data'
import { simulateApiResult } from './utils/api'
import { filterTasks, groupTasksByStatus } from './utils/taskBoard'
import { pushToast } from './utils/toast'
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts'
import { useRealtimeTaskUpdates } from './hooks/useRealtimeTaskUpdates'
import { useTaskHistory } from './hooks/useTaskHistory'
import { useTaskModal } from './hooks/useTaskModal'
import { useTheme } from './hooks/useTheme'
import ErrorBoundary from './components/ErrorBoundary'
import FilterToolbar from './components/FilterToolbar'
import HistoryToolbar from './components/HistoryToolbar'
import { DroppableColumn, VirtualizedTaskList } from './components/TaskColumn'
import { DragOverlayCard } from './components/TaskCard'
import TaskModal from './components/TaskModal'
import ToastStack from './components/ToastStack'

const INITIAL_TASKS = createSeededTasks(1100)

function App() {
  return (
    <ErrorBoundary>
      <TaskBoardApp />
    </ErrorBoundary>
  )
}

function TaskBoardApp() {
  const [search, setSearch] = useState('')
  const [assigneeFilter, setAssigneeFilter] = useState('all')
  const [priorityFilter, setPriorityFilter] = useState<'all' | TaskPriority>('all')
  const [pendingTaskIds, setPendingTaskIds] = useState<Record<string, true>>({})
  const [toasts, setToasts] = useState<Toast[]>([])
  const [activeDragId, setActiveDragId] = useState<string | null>(null)
  const [isMobileViewport, setIsMobileViewport] = useState(() => window.innerWidth <= 720)
  const searchInputRef = useRef<HTMLInputElement | null>(null)
  const { tasks, historyPast, historyFuture, commitTaskChange, removeHistoryEntry, undoLastAction, redoLastAction } = useTaskHistory(INITIAL_TASKS)
  const {
    isCreateOpen,
    editingTaskId,
    editingTask,
    draft,
    formError,
    conflictTaskId,
    isModalOpen,
    setDraft,
    setConflictTaskId,
    onOpenCreate,
    onOpenEdit,
    closeModal,
    submitModal,
  } = useTaskModal({ tasks, commitTaskChange, setToasts })
  const { theme, toggleTheme } = useTheme()

  useEffect(() => {
    function syncViewportSize() {
      setIsMobileViewport(window.innerWidth <= 720)
    }

    window.addEventListener('resize', syncViewportSize)
    return () => window.removeEventListener('resize', syncViewportSize)
  }, [])

  // distance:8 means drag only activates after 8px of movement,
  // which lets double-click fire normally without being swallowed by the drag listener
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }))

  // tokenRef: tracks the latest drop token per task — if a newer drop happens before
  // the API resolves, the stale callback sees a mismatched token and bails out
  const tokenRef = useRef<Record<string, string>>({})
  // historyTokenRef: maps taskId → history entry id so we can remove the optimistic
  // history entry on API failure before writing the rollback
  const historyTokenRef = useRef<Record<string, string>>({})

  const assignees = useMemo(() => {
    const unique = new Set(tasks.map((task) => task.assignee))
    return Array.from(unique).sort((a, b) => a.localeCompare(b))
  }, [tasks])

  const filteredTasks = useMemo(
    () => filterTasks(tasks, { search, assigneeFilter, priorityFilter }),
    [assigneeFilter, priorityFilter, search, tasks],
  )

  const groupedTasks = useMemo(() => groupTasksByStatus(filteredTasks), [filteredTasks])

  const highPriorityCount = useMemo(
    () => tasks.filter((task) => task.priority === 'high').length,
    [tasks],
  )

  const activeDragTask = useMemo(
    () => (activeDragId ? tasks.find((task) => task.id === activeDragId) ?? null : null),
    [activeDragId, tasks],
  )

  const rowHeight = isMobileViewport ? 280 : 210

  useKeyboardShortcuts({
    isModalOpen,
    searchInputRef,
    closeModal,
    submitModal,
    toggleTheme,
    undoLastAction,
    redoLastAction,
    onOpenCreate,
  })

  useRealtimeTaskUpdates({
    editingTaskId,
    commitTaskChange,
    setConflictTaskId,
    setToasts,
  })

  const handleDragStart = useCallback((event: DragStartEvent) => {
    setActiveDragId(String(event.active.id))
  }, [])

  const markTaskPending = useCallback((taskId: string, pending: boolean) => {
    setPendingTaskIds((current) => {
      if (!pending) {
        const next = { ...current }
        delete next[taskId]
        return next
      }
      return { ...current, [taskId]: true }
    })
  }, [])

  const onDropTask = useCallback((taskId: string, destinationStatus: TaskStatus) => {
    const currentTask = tasks.find((task) => task.id === taskId)
    if (!currentTask || currentTask.status === destinationStatus) {
      return
    }

    const token = crypto.randomUUID()
    tokenRef.current[taskId] = token
    markTaskPending(taskId, true)

    commitTaskChange(
      (current) =>
        current.map((task) =>
          task.id === taskId ? { ...task, status: destinationStatus } : task,
        ),
      {
        undoLabel: `Undo move ${currentTask.title}`,
        redoLabel: `Redo move ${currentTask.title}`,
      },
      {
        onRecord: (entryId) => {
          historyTokenRef.current[taskId] = entryId
        },
      },
    )

    void simulateApiResult().then((failed) => {
      const latestToken = tokenRef.current[taskId]
      if (latestToken !== token) {
        return
      }

      if (failed) {
        const historyId = historyTokenRef.current[taskId]
        removeHistoryEntry(historyId)
        commitTaskChange(
          (current) =>
            current.map((task) =>
              task.id === taskId ? { ...task, status: currentTask.status } : task,
            ),
          {
            undoLabel: `Undo rollback ${currentTask.title}`,
            redoLabel: `Redo rollback ${currentTask.title}`,
          },
          { track: false },
        )
        pushToast(setToasts, {
          message: `Update failed. Rolled back ${currentTask.title}.`,
          type: 'error',
        })
      }

      markTaskPending(taskId, false)
      delete tokenRef.current[taskId]
      delete historyTokenRef.current[taskId]
    })
  }, [markTaskPending, removeHistoryEntry, tasks])

  const handleDragEnd = useCallback((event: DragEndEvent) => {
    setActiveDragId(null)
    const { active, over } = event
    if (over) {
      onDropTask(String(active.id), over.id as TaskStatus)
    }
  }, [onDropTask])

  return (
    <main className="app-shell">
      <header className="hero-panel">
        <div>
          <h1>Task Board</h1>
          <p className="hero-copy">
            Drag tasks between columns, create and edit tasks, and filter by assignee or priority.
          </p>
        </div>

        <div className="stats-grid" aria-label="Board summary">
          <article className="stat-card">
            <span>Total tasks</span>
            <strong>{filteredTasks.length.toLocaleString()}</strong>
          </article>
          <article className="stat-card">
            <span>Assignees</span>
            <strong>{assignees.length}</strong>
          </article>
          <article className="stat-card">
            <span>High priority</span>
            <strong>{highPriorityCount.toLocaleString()}</strong>
          </article>
        </div>
      </header>

      <FilterToolbar
        search={search}
        assigneeFilter={assigneeFilter}
        priorityFilter={priorityFilter}
        assignees={assignees}
        theme={theme}
        searchInputRef={searchInputRef}
        onSearch={setSearch}
        onAssigneeChange={setAssigneeFilter}
        onPriorityChange={setPriorityFilter}
        onNewTask={onOpenCreate}
        onThemeToggle={toggleTheme}
      />

      <HistoryToolbar
        past={historyPast}
        future={historyFuture}
        onUndo={undoLastAction}
        onRedo={redoLastAction}
      />

      <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd} autoScroll={false}>
        <section className="board-grid" aria-label="Task columns">
          {STATUS_ORDER.map((status) => (
            <DroppableColumn
              key={status}
              status={status}
              count={groupedTasks[status].length}
            >
              <VirtualizedTaskList
                tasks={groupedTasks[status]}
                pendingTaskIds={pendingTaskIds}
                onOpenEdit={onOpenEdit}
                rowHeight={rowHeight}
              />
            </DroppableColumn>
          ))}
        </section>
        <DragOverlay>
          {activeDragTask ? (
            <DragOverlayCard task={activeDragTask} />
          ) : null}
        </DragOverlay>
      </DndContext>

      <ToastStack toasts={toasts} />

      {isModalOpen ? (
        <TaskModal
          isCreate={isCreateOpen}
          draft={draft}
          formError={formError}
          conflictTaskId={conflictTaskId}
          editingTask={editingTask}
          onClose={closeModal}
          onSubmit={submitModal}
          onDraftChange={(patch) => setDraft((d) => ({ ...d, ...patch }))}
        />
      ) : null}
    </main>
  )
}

export default App
