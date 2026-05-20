import { afterEach, describe, expect, it, vi } from 'vitest'

import type { Toast } from '../../../src/types'
import { pushToast } from '../../../src/utils/toast'

function createToastState(initial: Toast[] = []) {
  let state = initial

  const setToasts = vi.fn((updater: Toast[] | ((current: Toast[]) => Toast[])) => {
    state = typeof updater === 'function' ? updater(state) : updater
  })

  return {
    setToasts,
    getState: () => state,
  }
}

describe('pushToast', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('keeps only the last 3 existing toasts before appending a new one', () => {
    vi.useFakeTimers()
    vi.stubGlobal('window', globalThis)
    vi.stubGlobal('crypto', { randomUUID: () => 'new-id' })

    const { setToasts, getState } = createToastState([
      { id: '1', message: 'one', type: 'info' },
      { id: '2', message: 'two', type: 'info' },
      { id: '3', message: 'three', type: 'error' },
      { id: '4', message: 'four', type: 'info' },
    ])

    pushToast(setToasts, { message: 'five', type: 'error' })

    expect(getState()).toEqual([
      { id: '2', message: 'two', type: 'info' },
      { id: '3', message: 'three', type: 'error' },
      { id: '4', message: 'four', type: 'info' },
      { id: 'new-id', message: 'five', type: 'error' },
    ])
  })

  it('removes the toast after 4.5 seconds', () => {
    vi.useFakeTimers()
    vi.stubGlobal('window', globalThis)
    vi.stubGlobal('crypto', { randomUUID: () => 'toast-id' })

    const { setToasts, getState } = createToastState()

    pushToast(setToasts, { message: 'saved', type: 'info' })
    expect(getState()).toEqual([{ id: 'toast-id', message: 'saved', type: 'info' }])

    vi.advanceTimersByTime(4500)

    expect(getState()).toEqual([])
  })
})