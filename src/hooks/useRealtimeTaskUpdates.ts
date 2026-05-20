import { useEffect, useRef, type Dispatch, type SetStateAction } from 'react'

import type { Task, TaskStatus, Toast } from '../types'
import { STATUS_LABELS } from '../types'
import { randomInt, randomStatus } from '../utils/data'
import { pushToast } from '../utils/toast'

type CommitTaskChange = (
  updater: (current: Task[]) => Task[],
  labels: { undoLabel: string; redoLabel: string },
  options?: { track?: boolean; onRecord?: (entryId: string) => void },
) => void

type UseRealtimeTaskUpdatesOptions = {
  editingTaskId: string | null
  commitTaskChange: CommitTaskChange
  setConflictTaskId: Dispatch<SetStateAction<string | null>>
  setToasts: Dispatch<SetStateAction<Toast[]>>
}

export function useRealtimeTaskUpdates({
  editingTaskId,
  commitTaskChange,
  setConflictTaskId,
  setToasts,
}: UseRealtimeTaskUpdatesOptions) {
  const realtimeTimerRef = useRef<number | null>(null)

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
            const nextStatus: TaskStatus = randomStatus(selected.status)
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
  }, [commitTaskChange, editingTaskId, setConflictTaskId, setToasts])
}