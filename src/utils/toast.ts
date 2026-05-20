import type { Dispatch, SetStateAction } from 'react'
import type { Toast } from '../types'

export function pushToast(
  setToasts: Dispatch<SetStateAction<Toast[]>>,
  toast: Omit<Toast, 'id'>,
) {
  const id = crypto.randomUUID()
  // cap at 4 visible toasts: keep the last 3 existing ones then append the new one,
  // so rapid-fire events don't stack the screen with stale notifications
  setToasts((current) => [...current.slice(-3), { ...toast, id }])
  // each toast manages its own removal via its own closure over `id`,
  // so it always removes the right one regardless of what else changed
  window.setTimeout(() => {
    setToasts((current) => current.filter((t) => t.id !== id))
  }, 4500)
}
