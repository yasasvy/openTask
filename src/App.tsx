import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { DndContext, DragOverlay, PointerSensor, useSensor, useSensors, type DragEndEvent, type DragStartEvent } from '@dnd-kit/core'
import './App.css'

import type { Task, TaskDraft, TaskStatus, TaskPriority, HistoryEntry, Toast } from './types'
import { STATUS_ORDER, STATUS_LABELS } from './types'
import { createSeededTasks, randomInt, randomStatus } from './utils/data'
import { simulateApiResult } from './utils/api'
import { createDraftFromTask, filterTasks, groupTasksByStatus, parseDraftTags } from './utils/taskBoard'
import { pushToast } from './utils/toast'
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
  const [tasks, setTasks] = useState<Task[]>(INITIAL_TASKS)
  const [search, setSearch] = useState('')
  const [assigneeFilter, setAssigneeFilter] = useState('all')
  const [priorityFilter, setPriorityFilter] = useState<'all' | TaskPriority>('all')
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null)
  const [draft, setDraft] = useState<TaskDraft>({ title: '', description: '', assignee: '', priority: 'medium', tags: '' })
  const [formError, setFormError] = useState('')
  const [pendingTaskIds, setPendingTaskIds] = useState<Record<string, true>>({})
  const [toasts, setToasts] = useState<Toast[]>([])
  const [conflictTaskId, setConflictTaskId] = useState<string | null>(null)
  const [historyPast, setHistoryPast] = useState<HistoryEntry[]>([])
  const [historyFuture, setHistoryFuture] = useState<HistoryEntry[]>([])
  const [activeDragId, setActiveDragId] = useState<string | null>(null)
  const [theme, setTheme] = useState<'light' | 'dark'>('light')
  const [isMobileViewport, setIsMobileViewport] = useState(() => window.innerWidth <= 720)
  const searchInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])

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
  const realtimeTimerRef = useRef<number | null>(null)
  // replayingRef: guards commitTaskChange from recording undo/redo traversals
  // as new history entries — set true during undo/redo, false immediately after
  const replayingRef = useRef(false)

  // Central mutation point — every task change goes through here.
  // Runs the updater inside setTasks so it always operates on the latest state,
  // then records a before/after history entry unless we're replaying undo/redo
  // (replayingRef) or the caller explicitly opts out (track: false).
  // onRecord fires with the new entry's id so callers can reference it later (e.g. rollback).
  function commitTaskChange(
    updater: (current: Task[]) => Task[],
    labels: { undoLabel: string; redoLabel: string },
    options?: { track?: boolean; onRecord?: (entryId: string) => void },
  ) {
    setTasks((current) => {
      const next = updater(current)
      if (next === current) {
        return current
      }

      if (!replayingRef.current && options?.track !== false) {
        const entry: HistoryEntry = {
          id: crypto.randomUUID(),
          before: current,
          after: next,
          undoLabel: labels.undoLabel,
          redoLabel: labels.redoLabel,
        }
        // cap history at 50 entries to avoid unbounded memory growth
        setHistoryPast((past) => [...past.slice(Math.max(0, past.length - 49)), entry])
        setHistoryFuture([])
        options?.onRecord?.(entry.id)
      }

      return next
    })
  }

  const removeHistoryEntry = useCallback((historyId: string | undefined) => {
    if (!historyId) {
      return
    }
    setHistoryPast((past) => past.filter((entry) => entry.id !== historyId))
  }, [])

  // replayingRef is set before touching state so commitTaskChange (called indirectly
  // via setTasks) knows not to push these traversals onto the history stacks
  const undoLastAction = useCallback(() => {
    const latest = historyPast[historyPast.length - 1]
    if (!latest) {
      return
    }
    replayingRef.current = true
    setTasks(latest.before)
    setHistoryPast((past) => past.slice(0, -1))
    setHistoryFuture((future) => [latest, ...future].slice(0, 50))
    replayingRef.current = false
  }, [historyPast])

  const redoLastAction = useCallback(() => {
    const latest = historyFuture[0]
    if (!latest) {
      return
    }
    replayingRef.current = true
    setTasks(latest.after)
    setHistoryFuture((future) => future.slice(1))
    setHistoryPast((past) => [...past.slice(Math.max(0, past.length - 49)), latest])
    replayingRef.current = false
  }, [historyFuture])

  const toggleTheme = useCallback(() => {
    setTheme((current) => (current === 'light' ? 'dark' : 'light'))
  }, [])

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

  const editingTask = useMemo(
    () => (editingTaskId ? tasks.find((task) => task.id === editingTaskId) ?? null : null),
    [editingTaskId, tasks],
  )

  const activeDragTask = useMemo(
    () => (activeDragId ? tasks.find((task) => task.id === activeDragId) ?? null : null),
    [activeDragId, tasks],
  )

  const rowHeight = isMobileViewport ? 280 : 210

  useEffect(() => {
    if (!editingTask) {
      return
    }
    setDraft(createDraftFromTask(editingTask))
  }, [editingTask])

  const onOpenCreate = useCallback(() => {
    setEditingTaskId(null)
    setConflictTaskId(null)
    setFormError('')
    setDraft({ title: '', description: '', assignee: '', priority: 'medium', tags: '' })
    setIsCreateOpen(true)
  }, [])

  const onOpenEdit = useCallback((taskId: string) => {
    setIsCreateOpen(false)
    setConflictTaskId(null)
    setFormError('')
    setEditingTaskId(taskId)
  }, [])

  const closeModal = useCallback(() => {
    setIsCreateOpen(false)
    setEditingTaskId(null)
    setConflictTaskId(null)
    setFormError('')
  }, [])

  const validateDraft = useCallback(() => {
    if (!draft.title.trim() || !draft.description.trim() || !draft.assignee.trim()) {
      setFormError('Title, description, and assignee are required.')
      return false
    }
    setFormError('')
    return true
  }, [draft.assignee, draft.description, draft.title])

  const submitModal = useCallback(() => {
    if (!validateDraft()) {
      return
    }

    if (isCreateOpen) {
      const newTask: Task = {
        id: crypto.randomUUID(),
        title: draft.title.trim(),
        description: draft.description.trim(),
        status: 'todo',
        priority: draft.priority,
        assignee: draft.assignee.trim(),
        tags: parseDraftTags(draft.tags),
        createdAt: new Date().toISOString(),
      }
      commitTaskChange(
        (current) => [newTask, ...current],
        {
          undoLabel: `Undo create ${newTask.title}`,
          redoLabel: `Redo create ${newTask.title}`,
        },
      )
      pushToast(setToasts, { message: `Created: ${newTask.title}`, type: 'info' })
      closeModal()
      return
    }

    if (!editingTask) {
      return
    }

    commitTaskChange(
      (current) =>
        current.map((task) =>
          task.id === editingTask.id
            ? {
                ...task,
                title: draft.title.trim(),
                description: draft.description.trim(),
                assignee: draft.assignee.trim(),
                priority: draft.priority,
                tags: parseDraftTags(draft.tags),
              }
            : task,
        ),
      {
        undoLabel: `Undo edit ${editingTask.title}`,
        redoLabel: `Redo edit ${editingTask.title}`,
      },
    )
    pushToast(setToasts, { message: `Saved: ${draft.title.trim()}`, type: 'info' })
    closeModal()
  }, [closeModal, draft, editingTask, isCreateOpen, validateDraft])

  useEffect(() => {
    const isModalOpen = isCreateOpen || !!editingTask

    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented) {
        return
      }

      const target = event.target
      const isFormField =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement

      if (event.key === 'Escape' && isModalOpen) {
        event.preventDefault()
        closeModal()
        return
      }

      const isModifierPressed = event.metaKey || event.ctrlKey

      if (isModifierPressed && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        searchInputRef.current?.focus()
        searchInputRef.current?.select()
        return
      }

      if (isModalOpen && isModifierPressed && event.key === 'Enter') {
        event.preventDefault()
        submitModal()
        return
      }

      if (isModifierPressed && event.shiftKey && event.key.toLowerCase() === 'l') {
        event.preventDefault()
        toggleTheme()
        return
      }

      if (isFormField) {
        return
      }

      if (isModifierPressed && event.key.toLowerCase() === 'z') {
        event.preventDefault()
        if (event.shiftKey) {
          redoLastAction()
        } else {
          undoLastAction()
        }
        return
      }

      if (!isModalOpen && event.key.toLowerCase() === 'n') {
        event.preventDefault()
        onOpenCreate()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [closeModal, editingTask, isCreateOpen, onOpenCreate, redoLastAction, submitModal, toggleTheme, undoLastAction])

  // Simulates a second user making random task moves every 10–15 seconds.
  // Uses recursive setTimeout (not setInterval) so the interval is re-randomized
  // after each fire. Re-runs when editingTaskId changes so the conflict check
  // inside the callback always has the current value via closure.
  useEffect(() => {
    function scheduleRealtimeUpdate() {
      realtimeTimerRef.current = window.setTimeout(() => {
        commitTaskChange(
          (current) => {
            if (current.length === 0) {
              return current
            }
            const index = randomInt(0, current.length - 1)
            const selected = current[index]
            const next = current.slice()
            const nextStatus = randomStatus(selected.status)
            next[index] = { ...selected, status: nextStatus }

            pushToast(setToasts, {
              message: `External update: ${selected.title} moved to ${STATUS_LABELS[nextStatus]}`,
              type: 'info',
            })

            if (editingTaskId === selected.id) {
              setConflictTaskId(selected.id)
              pushToast(setToasts, {
                message: 'Conflict: this task changed while you were editing.',
                type: 'error',
              })
            }

            return next
          },
          {
            undoLabel: 'Undo external change',
            redoLabel: 'Redo external change',
          },
        )
        scheduleRealtimeUpdate()
      }, randomInt(10_000, 15_000))
    }

    scheduleRealtimeUpdate()
    return () => {
      if (realtimeTimerRef.current !== null) {
        window.clearTimeout(realtimeTimerRef.current)
      }
    }
  }, [editingTaskId])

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

  const isModalOpen = isCreateOpen || !!editingTask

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
