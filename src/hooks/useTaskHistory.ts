import { useCallback, useRef, useState } from 'react'

import type { HistoryEntry, Task } from '../types'

type HistoryLabels = {
  undoLabel: string
  redoLabel: string
}

type CommitOptions = {
  track?: boolean
  onRecord?: (entryId: string) => void
}

export function useTaskHistory(initialTasks: Task[]) {
  const [tasks, setTasks] = useState<Task[]>(initialTasks)
  const [historyPast, setHistoryPast] = useState<HistoryEntry[]>([])
  const [historyFuture, setHistoryFuture] = useState<HistoryEntry[]>([])
  const replayingRef = useRef(false)

  const commitTaskChange = useCallback(
    (
      updater: (current: Task[]) => Task[],
      labels: HistoryLabels,
      options?: CommitOptions,
    ) => {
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
          setHistoryPast((past) => [...past.slice(Math.max(0, past.length - 49)), entry])
          setHistoryFuture([])
          options?.onRecord?.(entry.id)
        }

        return next
      })
    },
    [],
  )

  const removeHistoryEntry = useCallback((historyId: string | undefined) => {
    if (!historyId) {
      return
    }
    setHistoryPast((past) => past.filter((entry) => entry.id !== historyId))
  }, [])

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

  return {
    tasks,
    setTasks,
    historyPast,
    historyFuture,
    commitTaskChange,
    removeHistoryEntry,
    undoLastAction,
    redoLastAction,
  }
}