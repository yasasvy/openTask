import { useCallback, useEffect, useMemo, useState, type Dispatch, type SetStateAction } from 'react'

import type { Task, TaskDraft, TaskPriority, Toast } from '../types'
import { createDraftFromTask, parseDraftTags } from '../utils/taskBoard'
import { pushToast } from '../utils/toast'

type CommitTaskChange = (
  updater: (current: Task[]) => Task[],
  labels: { undoLabel: string; redoLabel: string },
  options?: { track?: boolean; onRecord?: (entryId: string) => void },
) => void

type UseTaskModalOptions = {
  tasks: Task[]
  commitTaskChange: CommitTaskChange
  setToasts: Dispatch<SetStateAction<Toast[]>>
}

const EMPTY_DRAFT: TaskDraft = {
  title: '',
  description: '',
  assignee: '',
  priority: 'medium' as TaskPriority,
  tags: '',
}

export function useTaskModal({ tasks, commitTaskChange, setToasts }: UseTaskModalOptions) {
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null)
  const [draft, setDraft] = useState<TaskDraft>(EMPTY_DRAFT)
  const [formError, setFormError] = useState('')
  const [conflictTaskId, setConflictTaskId] = useState<string | null>(null)

  const editingTask = useMemo(
    () => (editingTaskId ? tasks.find((task) => task.id === editingTaskId) ?? null : null),
    [editingTaskId, tasks],
  )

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
    setDraft(EMPTY_DRAFT)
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
  }, [closeModal, commitTaskChange, draft, editingTask, isCreateOpen, setToasts, validateDraft])

  const isModalOpen = isCreateOpen || !!editingTask

  return {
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
  }
}